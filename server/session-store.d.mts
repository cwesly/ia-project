export interface SessionStore {
  getSession(sessionId: string): Promise<string | null>;
  setSession(sessionId: string, encryptedApiKey: string): Promise<unknown>;
  deleteSession(sessionId: string): Promise<void>;
  incrementRateLimit(sessionId: string): Promise<number>;
}

export function createSessionStore(options?: {
  url?: string;
  token?: string;
  requireRemote?: boolean;
}): SessionStore;
