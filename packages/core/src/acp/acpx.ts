import { randomUUID } from 'node:crypto'
import {
  createAcpRuntime,
  createAgentRegistry,
  type AcpJsonRpcMessage,
  type AcpRuntimeHandle,
  type AcpRuntimeTurn,
  type AcpSessionRecord,
} from 'acpx/runtime'
import {
  AcpSessionHost,
  splitAcpCommand,
  type AcpAvailableCommand,
  type AcpPermissionRequest,
  type AcpSession,
  type AcpSessionHostOptions,
  type AcpSessionOpenOptions,
  type AcpSessionUpdate,
} from './index.js'

type PromptBlock = { type: 'text'; text: string } | { type: 'image'; data: string; mimeType: string }
type Runtime = ReturnType<typeof createAcpRuntime>
type Metadata = { capabilities: AcpSession['capabilities']; configOptions: AcpSession['configOptions'] }
type AcpxSessionOpenOptions = AcpSessionOpenOptions & { replayHistory?: boolean }

export type AcpxSession = Metadata & {
  readonly bindingId: string
  readonly sessionId: string
  readonly runtime: Runtime
  readonly handle: AcpRuntimeHandle
  readonly listeners: Set<(update: AcpSessionUpdate) => void>
  readonly historyUpdates: readonly AcpSessionUpdate[]
  availableCommands?: AcpAvailableCommand[]
  permissionHandler?: (request: AcpPermissionRequest) => Promise<string | null> | string | null
  turn?: AcpRuntimeTurn
  pendingUpdates?: AcpSessionUpdate[]
  closing?: Promise<void>
}


type PromptOptions = {
  requestId?: string
  beforeStart?: () => void
  onStarted?: () => void
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

/** Lets acpx own prompt dispatch, cancellation, and final stream draining.
 * Wire observation retains provider-specific message metadata and commands
 * that aren't represented in acpx's normalized event model. */
export class AcpxSessionHost {
  private readonly closing = new Map<string, Promise<void>>()
  private readonly sessions = new Map<string, Promise<AcpxSession>>()
  private readonly metadataHost: AcpSessionHost
  private readonly registry: ReturnType<typeof createAgentRegistry>
  private readonly agentProcessEnv: Record<string, string>

  constructor(options: Pick<AcpSessionHostOptions, 'command' | 'env' | 'clientName'>) {
    const { command, args } = splitAcpCommand(options.command)
    this.registry = createAgentRegistry({ overrides: { cody: [command, ...args] } })
    this.agentProcessEnv = Object.fromEntries(Object.entries(options.env ?? {}).filter(
      (entry): entry is [string, string] => entry[1] !== undefined,
    ))
    // acpx does not expose session/list. Keep this short-lived ACP connection
    // for the picker, with no ownership of any prompt or attached session.
    this.metadataHost = new AcpSessionHost(options)
  }

  get size(): number { return this.sessions.size }

  list(cwd: string) { return this.metadataHost.list(cwd) }

  async probe(timeoutMs?: number): Promise<void> {
    const runtime = this.createRuntime(process.cwd(), timeoutMs)
    try {
      const report = await runtime.doctor()
      if (!report.ok) throw new Error(report.message)
    } finally {
      await runtime.shutdown()
    }
  }

  async open(options: AcpxSessionOpenOptions): Promise<AcpxSession> {
    let pending = this.sessions.get(options.bindingId)
    if (!pending) {
      pending = this.openSession(options)
      this.sessions.set(options.bindingId, pending)
      void pending.catch(() => {
        if (this.sessions.get(options.bindingId) === pending) this.sessions.delete(options.bindingId)
      })
    }
    const session = await pending
    if (options.sessionId && options.sessionId !== session.sessionId) {
      throw new Error('ACP 会话绑定与请求的原生 Session 不一致')
    }
    return session
  }

  private async openSession(options: AcpxSessionOpenOptions): Promise<AcpxSession> {
    await this.closing.get(options.bindingId)
    const metadata: Metadata = { capabilities: {}, configOptions: [] }
    const pendingMethods = new Map<string | number, string>()
    const commands = new Map<string, AcpAvailableCommand[]>()
    let session: AcpxSession | undefined
    const runtime = this.createRuntime(options.cwd, options.timeoutMs, (direction, message) => {
      if (direction === 'outbound' && 'method' in message && 'id' in message && message.id != null) {
        pendingMethods.set(message.id, message.method)
        return
      }
      if (direction !== 'inbound') return
      if ('id' in message && message.id != null && !('method' in message)) {
        const method = pendingMethods.get(message.id)
        pendingMethods.delete(message.id)
        if (!('result' in message) || !isObject(message.result)) return
        if (method === 'initialize' && isObject(message.result.agentCapabilities)) {
          metadata.capabilities = message.result.agentCapabilities as AcpSession['capabilities']
          if (session) session.capabilities = metadata.capabilities
        }
        if (Array.isArray(message.result.configOptions)) {
          metadata.configOptions = message.result.configOptions
          if (session) session.configOptions = metadata.configOptions
        }
      }
      if (!('method' in message) || message.method !== 'session/update' || !isObject(message.params)) return
      const { update, sessionId } = message.params
      if (!isObject(update) || typeof update.sessionUpdate !== 'string' || typeof sessionId !== 'string') return
      const nativeUpdate = update as AcpSessionUpdate
      if (nativeUpdate.sessionUpdate === 'available_commands_update') {
        if (!session) commands.set(sessionId, nativeUpdate.availableCommands)
        else if (sessionId === session.sessionId) session.availableCommands = nativeUpdate.availableCommands
      }
      if (session?.sessionId !== sessionId || session.closing) return
      if (nativeUpdate.sessionUpdate === 'config_option_update') session.configOptions = nativeUpdate.configOptions
      if (session.pendingUpdates) session.pendingUpdates.push(nativeUpdate)
      else for (const listener of session.listeners) listener(nativeUpdate)
    })
    try {
      const input = { sessionKey: options.bindingId, agent: 'cody', cwd: options.cwd, mode: 'persistent' as const }
      let handle = await runtime.ensureSession({ ...input, resumeSessionId: options.sessionId })
      const sessionId = handle.backendSessionId
      if (!sessionId || (options.sessionId && options.sessionId !== sessionId)) {
        throw new Error('ACP 未返回所请求的原生 Session')
      }
      // Pin newly allocated sessions too. Reconnects must never silently create
      // a replacement conversation under an existing CodyWork binding.
      if (!options.sessionId) handle = await runtime.ensureSession({ ...input, resumeSessionId: sessionId })
      // acpx prefers session/resume, which restores model context without
      // replaying messages. Read the transcript on a separate connection
      // before handing out the live session, so it cannot overlap new turns.
      const historyUpdates = options.replayHistory && options.sessionId && metadata.capabilities.loadSession
        ? await this.metadataHost.loadHistory(sessionId, options.cwd, options.timeoutMs ?? 20_000)
        : []
      session = {
        ...metadata, bindingId: options.bindingId, sessionId, runtime, handle,
        listeners: new Set(), availableCommands: commands.get(sessionId), historyUpdates,
      }
      commands.clear()
      return session
    } catch (error) {
      await runtime.shutdown()
      throw error
    }
  }

  subscribe(session: AcpxSession, listener: (update: AcpSessionUpdate) => void): () => void {
    session.listeners.add(listener)
    return () => session.listeners.delete(listener)
  }

  async listAvailableCommands(session: AcpxSession, timeoutMs = 1000): Promise<AcpAvailableCommand[]> {
    if (session.availableCommands) return session.availableCommands
    return new Promise(resolve => {
      const timer = setTimeout(() => finish([]), timeoutMs)
      const stop = this.subscribe(session, update => {
        if (update.sessionUpdate === 'available_commands_update') finish(update.availableCommands)
      })
      function finish(value: AcpAvailableCommand[]): void {
        clearTimeout(timer)
        stop()
        resolve(value)
      }
    })
  }

  setPermissionHandler(session: AcpxSession, handler: AcpxSession['permissionHandler']): void {
    session.permissionHandler = handler
  }

  async prompt(session: AcpxSession, blocks: PromptBlock[], options: PromptOptions = {}): Promise<{ stopReason?: string }> {
    if (session.closing || session.turn) throw new Error('ACP Session 当前无法接收新消息')
    const turn = session.runtime.startTurn({
      handle: session.handle,
      requestId: options.requestId ?? randomUUID(),
      // ACP turns can stay open while the user decides an approval. Keep only
      // the connection deadline and let CodyWork's Stop action cancel turns.
      timeoutMs: 0,
      mode: 'prompt',
      assertActive: options.beforeStart,
      text: blocks.flatMap(block => block.type === 'text' ? [block.text] : []).join('\n\n'),
      attachments: blocks.flatMap(block => block.type === 'image' ? [{ mediaType: block.mimeType, data: block.data }] : []),
      onPermissionRequest: async ({ raw }) => {
        const optionId = await session.permissionHandler?.({ options: raw.options, toolCall: raw.toolCall })
        return optionId ? { outcome: 'selected', optionId } : { outcome: 'cancel' }
      },
    })
    session.turn = turn
    session.pendingUpdates = []
    try {
      // The caller may choose not to render admission but the promise must
      // still be observed on transport/setup failure or cancellation.
      const started = turn.promptStarted.then(() => {
        options.onStarted?.()
        const updates = session.pendingUpdates ?? []
        session.pendingUpdates = undefined
        for (const update of updates) {
          for (const listener of session.listeners) listener(update)
        }
      })
      void started.catch(() => undefined)
      const result = await turn.result
      if (result.status === 'failed') throw new Error(result.error.message)
      if (result.status === 'cancelled') return { stopReason: 'cancelled' }
      await started
      return { stopReason: result.stopReason }
    } finally {
      session.turn = undefined
      session.pendingUpdates = undefined
    }
  }

  async cancel(session: AcpxSession): Promise<void> { await session.turn?.cancel() }

  async setConfigOption(session: AcpxSession, key: string, value: string): Promise<void> {
    const result = await session.runtime.setConfigOption({ handle: session.handle, key, value })
    if (result?.configOptions) session.configOptions = result.configOptions as AcpSession['configOptions']
  }

  close(session: AcpxSession): Promise<void> {
    if (!session.closing) {
      session.listeners.clear()
      session.permissionHandler = undefined
      session.closing = session.runtime.shutdown()
      this.sessions.delete(session.bindingId)
      this.closing.set(session.bindingId, session.closing)
      void session.closing.finally(() => this.closing.delete(session.bindingId)).catch(() => undefined)
    }
    return session.closing
  }

  terminate(session: AcpxSession): void { void this.close(session).catch(() => undefined) }

  static supportsImage(session: AcpxSession): boolean { return session.capabilities.promptCapabilities?.image === true }

  private createRuntime(
    cwd: string,
    timeoutMs?: number,
    onAcpMessage?: (direction: 'inbound' | 'outbound', message: AcpJsonRpcMessage) => void,
  ): Runtime {
    const records = new Map<string, AcpSessionRecord>()
    return createAcpRuntime({
      cwd,
      agentRegistry: this.registry,
      agentProcessEnv: this.agentProcessEnv,
      sessionStore: {
        load: async id => records.get(id),
        save: async record => { records.set(record.acpxRecordId, record) },
      },
      probeAgent: 'cody',
      timeoutMs: timeoutMs ?? 60_000,
      permissionMode: 'deny-all',
      fs: false,
      terminal: false,
      onAcpMessage,
    })
  }
}
