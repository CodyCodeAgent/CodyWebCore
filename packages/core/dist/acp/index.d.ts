import { type ChildProcessWithoutNullStreams } from 'node:child_process';
import { type ClientConnection, type InitializeResponse, type PermissionOption, type SessionConfigOption, type SessionUpdate } from '@agentclientprotocol/sdk';
export type AcpSession = {
    readonly bindingId: string;
    readonly sessionId: string;
    readonly process: ChildProcessWithoutNullStreams;
    readonly connection: ClientConnection;
    readonly capabilities: NonNullable<InitializeResponse['agentCapabilities']>;
    configOptions: SessionConfigOption[];
    availableCommands?: AcpAvailableCommand[];
    closed: boolean;
    updateListeners: Set<(update: SessionUpdate) => void>;
    permissionHandler: ((request: AcpPermissionRequest) => Promise<string | null> | string | null) | null;
};
export type AcpAvailableCommand = Extract<SessionUpdate, {
    sessionUpdate: 'available_commands_update';
}>['availableCommands'][number];
export type AcpPermissionRequest = {
    options: PermissionOption[];
    toolCall: unknown;
};
export type { PermissionOption as AcpPermissionOption, SessionConfigOption as AcpSessionConfigOption, SessionUpdate as AcpSessionUpdate, } from '@agentclientprotocol/sdk';
export type AcpSessionHostOptions = {
    command: string;
    env?: NodeJS.ProcessEnv;
    clientName?: string;
    /** Optional ACP authentication method id (e.g. 'gemini-api-key' for Gemini CLI). */
    authMethodId?: string;
    authMeta?: Record<string, unknown>;
};
export type AcpSessionOpenOptions = {
    bindingId: string;
    cwd: string;
    sessionId?: string;
    timeoutMs?: number;
};
export type AcpNativeSessionSummary = {
    sessionId: string;
    title?: string;
    cwd?: string;
};
export declare const DEFAULT_ANTIGRAVITY_ACP_COMMAND = "agy acp";
export declare const DEFAULT_GEMINI_ACP_COMMAND = "agy acp";
export declare function createAntigravityAcpHostOptions(options?: Partial<AcpSessionHostOptions>): AcpSessionHostOptions;
export declare const createGeminiAcpHostOptions: typeof createAntigravityAcpHostOptions;
export declare function splitAcpCommand(value: string): {
    command: string;
    args: string[];
};
/** Provider-neutral ACP process/session owner. Core owns transport and native
 * Session lifecycle; products map updates into their own presentation model. */
export declare class AcpSessionHost {
    private readonly options;
    private readonly sessions;
    constructor(options: AcpSessionHostOptions);
    get size(): number;
    probe(timeoutMs?: number): Promise<void>;
    open(options: AcpSessionOpenOptions): Promise<AcpSession>;
    require(bindingId: string): AcpSession;
    subscribe(session: AcpSession, listener: (update: SessionUpdate) => void): () => void;
    listAvailableCommands(session: AcpSession, timeoutMs?: number): Promise<AcpAvailableCommand[]>;
    setPermissionHandler(session: AcpSession, handler: AcpSession['permissionHandler']): void;
    prompt(session: AcpSession, prompt: Array<{
        type: 'text';
        text: string;
    } | {
        type: 'image';
        data: string;
        mimeType: string;
    }>): Promise<{
        stopReason?: string;
    }>;
    cancel(session: AcpSession): Promise<void>;
    setConfigOption(session: AcpSession, configId: string, value: string): Promise<void>;
    list(cwd: string): Promise<AcpNativeSessionSummary[]>;
    loadHistory(sessionId: string, cwd: string, timeoutMs: number): Promise<SessionUpdate[]>;
    close(session: AcpSession): Promise<void>;
    terminate(session: AcpSession): void;
    closeAll(): Promise<void>;
    static supportsImage(session: AcpSession): boolean;
    private openConnection;
    private loadOrResume;
    private closeConnection;
    private assertOwned;
}
export { AcpxSessionHost, type AcpxSession } from './acpx.js';
//# sourceMappingURL=index.d.ts.map