import type { IncomingMessage, ServerResponse } from "node:http";
import type { SessionStore } from "./session-store.mjs";

export function createApiHandler(options: {
  allowedOrigin: string | string[];
  secureCookies: boolean;
  sessionSecret: string;
  sessionStore: SessionStore;
}): (
  request: IncomingMessage,
  response: ServerResponse,
) => Promise<boolean>;
