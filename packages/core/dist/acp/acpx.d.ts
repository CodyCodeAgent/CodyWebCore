import { createAcpRuntime, type AcpRuntimeHandle, type AcpRuntimeTurn } from 'acpx/runtime';
import { type AcpAvailableCommand, type AcpPermissionRequest, type AcpSession, type AcpSessionHostOptions, type AcpSessionOpenOptions, type AcpSessionUpdate } from './index.js';
type PromptBlock = {
    type: 'text';
    text: string;
} | {
    type: 'image';
    data: string;
    mimeType: string;
};
type Runtime = ReturnType<typeof createAcpRuntime>;
type Metadata = {
    capabilities: AcpSession['capabilities'];
    configOptions: AcpSession['configOptions'];
};
type AcpxSessionOpenOptions = AcpSessionOpenOptions & {
    replayHistory?: boolean;
};
export type AcpxSession = Metadata & {
    readonly bindingId: string;
    readonly sessionId: string;
    readonly runtime: Runtime;
    readonly handle: AcpRuntimeHandle;
    readonly listeners: Set<(update: AcpSessionUpdate) => void>;
    readonly historyUpdates: readonly AcpSessionUpdate[];
    availableCommands?: AcpAvailableCommand[];
    permissionHandler?: (request: AcpPermissionRequest) => Promise<string | null> | string | null;
    turn?: AcpRuntimeTurn;
    pendingUpdates?: AcpSessionUpdate[];
    closing?: Promise<void>;
};
type PromptOptions = {
    requestId?: string;
    beforeStart?: () => void;
    onStarted?: () => void;
};
/** Lets acpx own prompt dispatch, cancellation, and final stream draining.
 * Wire observation retains provider-specific message metadata and commands
 * that aren't represented in acpx's normalized event model. */
export declare class AcpxSessionHost {
    private readonly closing;
    private readonly sessions;
    private readonly metadataHost;
    private readonly registry;
    private readonly agentProcessEnv;
    constructor(options: Pick<AcpSessionHostOptions, 'command' | 'env' | 'clientName'>);
    get size(): number;
    list(cwd: string): Promise<import("./index.js").AcpNativeSessionSummary[]>;
    probe(timeoutMs?: number): Promise<void>;
    open(options: AcpxSessionOpenOptions): Promise<AcpxSession>;
    private openSession;
    subscribe(session: AcpxSession, listener: (update: AcpSessionUpdate) => void): () => void;
    listAvailableCommands(session: AcpxSession, timeoutMs?: number): Promise<AcpAvailableCommand[]>;
    setPermissionHandler(session: AcpxSession, handler: AcpxSession['permissionHandler']): void;
    prompt(session: AcpxSession, blocks: PromptBlock[], options?: PromptOptions): Promise<{
        stopReason?: string;
    }>;
    cancel(session: AcpxSession): Promise<void>;
    setConfigOption(session: AcpxSession, key: string, value: string): Promise<void>;
    close(session: AcpxSession): Promise<void>;
    terminate(session: AcpxSession): void;
    static supportsImage(session: AcpxSession): boolean;
    private createRuntime;
}
export {};
//# sourceMappingURL=acpx.d.ts.map