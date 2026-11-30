import { spawn, type ChildProcessWithoutNullStreams } from 'node:child_process'
import { Readable, Writable } from 'node:stream'
import {
  client,
  methods,
  ndJsonStream,
  PROTOCOL_VERSION,
  type ClientConnection,
  type InitializeResponse,
  type PermissionOption,
  type SessionConfigOption,
  type SessionUpdate,
} from '@agentclientprotocol/sdk'

export type AcpSession = {
  readonly bindingId: string
  readonly sessionId: string
  readonly process: ChildProcessWithoutNullStreams
  readonly connection: ClientConnection
  readonly capabilities: NonNullable<InitializeResponse['agentCapabilities']>
  configOptions: SessionConfigOption[]
  availableCommands?: AcpAvailableCommand[]
  closed: boolean
  updateListeners: Set<(update: SessionUpdate) => void>
  permissionHandler: ((request: AcpPermissionRequest) => Promise<string | null> | string | null) | null
}

export type AcpAvailableCommand = Extract<SessionUpdate, { sessionUpdate: 'available_commands_update' }>['availableCommands'][number]

export type AcpPermissionRequest = { options: PermissionOption[]; toolCall: unknown }

export type {
  PermissionOption as AcpPermissionOption,
  SessionConfigOption as AcpSessionConfigOption,
  SessionUpdate as AcpSessionUpdate,
} from '@agentclientprotocol/sdk'

export type AcpSessionHostOptions = {
  command: string
  env?: NodeJS.ProcessEnv
  clientName?: string
  /** Optional ACP authentication method id (e.g. 'gemini-api-key' for Gemini CLI). */
  authMethodId?: string
  authMeta?: Record<string, unknown>
}
export type AcpSessionOpenOptions = { bindingId: string; cwd: string; sessionId?: string; timeoutMs?: number }
export type AcpNativeSessionSummary = { sessionId: string; title?: string; cwd?: string }

export const DEFAULT_ANTIGRAVITY_ACP_COMMAND = 'agy acp'
export const DEFAULT_GEMINI_ACP_COMMAND = DEFAULT_ANTIGRAVITY_ACP_COMMAND

export function createAntigravityAcpHostOptions(
  options: Partial<AcpSessionHostOptions> = {},
): AcpSessionHostOptions {
  const command = options.command?.trim()
    || globalThis.process.env.CODY_ANTIGRAVITY_COMMAND?.trim()
    || globalThis.process.env.CODY_GEMINI_COMMAND?.trim()
    || DEFAULT_ANTIGRAVITY_ACP_COMMAND
  return {
    clientName: 'cody-web-core',
    ...options,
    command,
  }
}

export const createGeminiAcpHostOptions = createAntigravityAcpHostOptions

export function splitAcpCommand(value: string): { command: string; args: string[] } {
  const parts = value.match(/(?:[^\s"']+|"[^"]*"|'[^']*')+/g)?.map((part) => part.replace(/^("|')|("|')$/g, '')) ?? []
  if (!parts[0]) throw new Error('ACP 启动命令不能为空')
  return { command: parts[0], args: parts.slice(1) }
}

function withTimeout<T>(request: Promise<T>, timeoutMs: number | undefined, label: string): Promise<T> {
  if (timeoutMs === undefined) return request
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`${label}超时`)), timeoutMs)
    void request.then(value => { clearTimeout(timer); resolve(value) }, error => { clearTimeout(timer); reject(error) })
  })
}

/** Provider-neutral ACP process/session owner. Core owns transport and native
 * Session lifecycle; products map updates into their own presentation model. */
export class AcpSessionHost {
  private readonly sessions = new Map<string, AcpSession>()
  constructor(private readonly options: AcpSessionHostOptions) {}
  get size(): number { return this.sessions.size }

  async probe(timeoutMs?: number): Promise<void> { const opened = await this.openConnection(timeoutMs); await this.closeConnection(opened) }

  async open(options: AcpSessionOpenOptions): Promise<AcpSession> {
    const existing = this.sessions.get(options.bindingId)
    if (existing) {
      if (options.sessionId && existing.sessionId !== options.sessionId) throw new Error('ACP 会话绑定与请求的原生 Session 不一致')
      return existing
    }
    const opened = await this.openConnection(options.timeoutMs)
    try {
      const response = await withTimeout(options.sessionId
        ? this.loadOrResume(opened, options.sessionId, options.cwd)
        : opened.connection.agent.request(methods.agent.session.new, { cwd: options.cwd, mcpServers: [] }), options.timeoutMs, 'ACP 会话启动')
      const sessionId = options.sessionId ?? (response as { sessionId: string }).sessionId
      const session: AcpSession = {
        bindingId: options.bindingId, sessionId, process: opened.process, connection: opened.connection,
        capabilities: opened.capabilities, configOptions: (response as { configOptions?: SessionConfigOption[] }).configOptions ?? [],
        closed: false, updateListeners: new Set(), permissionHandler: null,
      }
      opened.attach(session)
      this.sessions.set(options.bindingId, session)
      return session
    } catch (error) { await this.closeConnection(opened); throw error }
  }

  require(bindingId: string): AcpSession {
    const session = this.sessions.get(bindingId)
    if (!session || session.closed) throw new Error('ACP conversation runtime is not available')
    return session
  }

  subscribe(session: AcpSession, listener: (update: SessionUpdate) => void): () => void {
    this.assertOwned(session); session.updateListeners.add(listener); return () => session.updateListeners.delete(listener)
  }
  async listAvailableCommands(session: AcpSession, timeoutMs = 1000): Promise<AcpAvailableCommand[]> {
    this.assertOwned(session)
    if (session.availableCommands !== undefined) return session.availableCommands
    return new Promise(resolve => {
      const timer = setTimeout(() => finish([]), timeoutMs)
      const stop = this.subscribe(session, update => {
        if (update.sessionUpdate === 'available_commands_update') finish(update.availableCommands)
      })
      function finish(commands: AcpAvailableCommand[]): void {
        clearTimeout(timer)
        stop()
        resolve(commands)
      }
    })
  }
  setPermissionHandler(session: AcpSession, handler: AcpSession['permissionHandler']): void { this.assertOwned(session); session.permissionHandler = handler }
  async prompt(session: AcpSession, prompt: Array<{ type: 'text'; text: string } | { type: 'image'; data: string; mimeType: string }>): Promise<{ stopReason?: string }> {
    this.assertOwned(session)
    return await session.connection.agent.request(methods.agent.session.prompt, { sessionId: session.sessionId, prompt }) as { stopReason?: string }
  }
  async cancel(session: AcpSession): Promise<void> { this.assertOwned(session); await session.connection.agent.notify(methods.agent.session.cancel, { sessionId: session.sessionId }) }
  async setConfigOption(session: AcpSession, configId: string, value: string): Promise<void> {
    this.assertOwned(session)
    const response = await session.connection.agent.request(methods.agent.session.setConfigOption, { sessionId: session.sessionId, configId, value }) as { configOptions?: SessionConfigOption[] }
    if (response.configOptions) session.configOptions = response.configOptions
  }
  async list(cwd: string): Promise<AcpNativeSessionSummary[]> {
    const opened = await this.openConnection()
    try {
      if (!opened.capabilities.sessionCapabilities?.list) throw new Error('当前 ACP 未声明 session/list 能力')
      const response = await opened.connection.agent.request(methods.agent.session.list, { cwd })
      return response.sessions.map((item) => ({ sessionId: item.sessionId, ...(item.title ? { title: item.title } : {}), ...(item.cwd ? { cwd: item.cwd } : {}) }))
    } finally { await this.closeConnection(opened) }
  }
  async loadHistory(sessionId: string, cwd: string, timeoutMs: number): Promise<SessionUpdate[]> {
    const updates: SessionUpdate[] = []
    const opened = await this.openConnection(timeoutMs, (nativeId, update) => {
      if (nativeId === sessionId) updates.push(update)
    })
    try {
      if (!opened.capabilities.loadSession) return []
      await withTimeout(opened.connection.agent.request(methods.agent.session.load, { sessionId, cwd, mcpServers: [] }), timeoutMs, 'ACP 历史读取')
      return updates
    } finally {
      await this.closeConnection(opened)
    }
  }
  async close(session: AcpSession): Promise<void> { this.terminate(session) }
  terminate(session: AcpSession): void {
    if (session.closed) return
    session.closed = true; this.sessions.delete(session.bindingId); session.permissionHandler = null; session.updateListeners.clear(); session.connection.close()
    if (!session.process.killed) session.process.kill()
  }
  async closeAll(): Promise<void> { await Promise.all([...this.sessions.values()].map((session) => this.close(session))) }
  static supportsImage(session: AcpSession): boolean { return session.capabilities.promptCapabilities?.image === true }

  private async openConnection(timeoutMs?: number, onUpdate?: (sessionId: string, update: SessionUpdate) => void): Promise<{ process: ChildProcessWithoutNullStreams; connection: ClientConnection; capabilities: NonNullable<InitializeResponse['agentCapabilities']>; attach: (session: AcpSession) => void }> {
    const { command, args } = splitAcpCommand(this.options.command)
    const process = spawn(command, args, { stdio: ['pipe', 'pipe', 'pipe'], env: { ...globalThis.process.env, ...this.options.env } })
    let stderrTail = ''
    process.stderr.on('data', (chunk: Buffer) => {
      stderrTail = (stderrTail + chunk.toString('utf8')).slice(-1500)
    })
    process.stdin.on('error', () => undefined)
    const processExitedEarly = new Promise<never>((_, reject) => {
      process.once('error', reject)
      process.once('exit', (code, signal) => {
        reject(new Error(`ACP 进程提前退出 (${signal ?? code ?? 'unknown'})`))
      })
    })
    void processExitedEarly.catch(() => undefined)
    const app = client({ name: this.options.clientName ?? 'cody-web-core' })
    let session: AcpSession | undefined
    let initialCommands: { sessionId: string; commands: AcpAvailableCommand[] } | undefined
    app.onNotification(methods.client.session.update, ({ params }) => {
      onUpdate?.(params.sessionId, params.update)
      if (params.update.sessionUpdate === 'available_commands_update') {
        if (!session) initialCommands = { sessionId: params.sessionId, commands: params.update.availableCommands }
        else if (params.sessionId === session.sessionId) session.availableCommands = params.update.availableCommands
      }
      if (session && params.sessionId === session.sessionId) for (const listener of session.updateListeners) listener(params.update)
    })
    app.onRequest(methods.client.session.requestPermission, async ({ params }) => {
      if (!session || params.sessionId !== session.sessionId) return { outcome: { outcome: 'cancelled' } }
      const optionId = await session.permissionHandler?.({ options: params.options, toolCall: params.toolCall })
      return optionId ? { outcome: { outcome: 'selected', optionId } } : { outcome: { outcome: 'cancelled' } }
    })
    const connection = app.connect(ndJsonStream(Writable.toWeb(process.stdin), Readable.toWeb(process.stdout) as unknown as ReadableStream<Uint8Array>))
    try {
      const initialized = await withTimeout(Promise.race([
        connection.agent.request(methods.agent.initialize, { protocolVersion: PROTOCOL_VERSION, clientCapabilities: {} }),
        processExitedEarly,
      ]), timeoutMs, 'ACP 初始化')
      if (this.options.authMethodId?.trim()) {
        await Promise.race([
          connection.agent.request(methods.agent.authenticate, {
            methodId: this.options.authMethodId.trim(),
            ...(this.options.authMeta ? { _meta: this.options.authMeta } : {}),
          }),
          processExitedEarly,
        ])
      }
      return {
        process, connection, capabilities: initialized.agentCapabilities ?? {},
        attach: (value) => {
          session = value
          if (initialCommands?.sessionId === value.sessionId) value.availableCommands = initialCommands.commands
          initialCommands = undefined
        },
      }
    } catch (error) {
      connection.close(error)
      if (!process.killed) process.kill()
      const detail = stderrTail.trim() || (error instanceof Error ? error.message : '')
      throw new Error(detail ? `ACP 初始化失败：${detail}` : 'ACP 初始化失败')
    }
  }
  private async loadOrResume(opened: Awaited<ReturnType<AcpSessionHost['openConnection']>>, sessionId: string, cwd: string): Promise<unknown> {
    if (opened.capabilities.loadSession) return await opened.connection.agent.request(methods.agent.session.load, { sessionId, cwd, mcpServers: [] })
    if (opened.capabilities.sessionCapabilities?.resume) return await opened.connection.agent.request(methods.agent.session.resume, { sessionId, cwd })
    throw new Error('当前 ACP 未声明恢复原生 Session 的能力')
  }
  private async closeConnection(opened: { process: ChildProcessWithoutNullStreams; connection: ClientConnection }): Promise<void> { opened.connection.close(); if (!opened.process.killed) opened.process.kill() }
  private assertOwned(session: AcpSession): void { if (this.sessions.get(session.bindingId) !== session || session.closed) throw new Error('ACP conversation runtime is not available') }
}

export { AcpxSessionHost, type AcpxSession } from './acpx.js'
