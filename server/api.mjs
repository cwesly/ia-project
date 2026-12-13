import {
  createCipheriv,
  createDecipheriv,
  randomBytes,
} from "node:crypto";
import { GoogleGenAI } from "@google/genai";

const DEV_COOKIE_NAME = "ia_session";
const SECURE_COOKIE_NAME = "__Host-ia_session";
const MAX_SEARCHES_PER_WINDOW = 20;
const MAX_BODY_BYTES = 8 * 1024;
const SESSION_AAD = Buffer.from("significados-session-v1");

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function sendJson(response, status, payload, headers = {}) {
  response.writeHead(status, {
    "Cache-Control": "no-store",
    "Content-Type": "application/json; charset=utf-8",
    "Referrer-Policy": "no-referrer",
    "X-Content-Type-Options": "nosniff",
    ...headers,
  });
  response.end(JSON.stringify(payload));
}

function readCookie(request, cookieName) {
  const cookies = request.headers.cookie?.split(";") ?? [];

  for (const cookie of cookies) {
    const separator = cookie.indexOf("=");
    if (separator < 0) continue;

    if (cookie.slice(0, separator).trim() === cookieName) {
      return cookie.slice(separator + 1).trim();
    }
  }

  return null;
}

function readSessionId(request, cookieName) {
  const sessionId = readCookie(request, cookieName);
  return sessionId && /^[A-Za-z0-9_-]{43}$/.test(sessionId)
    ? sessionId
    : null;
}

async function readJson(request) {
  const contentLength = Number(request.headers["content-length"] ?? 0);
  if (contentLength > MAX_BODY_BYTES) {
    throw new HttpError(413, "A solicitação excede o limite permitido.");
  }

  if (request.body !== undefined) {
    let body = request.body;
    if (typeof body === "string") {
      try {
        body = JSON.parse(body);
      } catch {
        throw new HttpError(400, "Corpo JSON inválido.");
      }
    }

    if (Buffer.byteLength(JSON.stringify(body) ?? "") > MAX_BODY_BYTES) {
      throw new HttpError(413, "A solicitação excede o limite permitido.");
    }

    return body;
  }

  const chunks = [];
  let size = 0;

  for await (const chunk of request) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    size += buffer.length;
    if (size > MAX_BODY_BYTES) {
      throw new HttpError(413, "A solicitação excede o limite permitido.");
    }
    chunks.push(buffer);
  }

  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    throw new HttpError(400, "Corpo JSON inválido.");
  }
}

function encryptApiKey(apiKey, secretKey) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", secretKey, iv);
  cipher.setAAD(SESSION_AAD);
  const ciphertext = Buffer.concat([
    cipher.update(apiKey, "utf8"),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();

  return [
    "v1",
    iv.toString("base64url"),
    ciphertext.toString("base64url"),
    authTag.toString("base64url"),
  ].join(".");
}

function decryptApiKey(encryptedApiKey, secretKey) {
  if (!encryptedApiKey || encryptedApiKey.length > 2048) return null;

  const parts = encryptedApiKey.split(".");
  if (
    parts.length !== 4 ||
    parts[0] !== "v1" ||
    !parts.slice(1).every((part) => /^[A-Za-z0-9_-]+$/.test(part))
  ) {
    return null;
  }

  const iv = Buffer.from(parts[1], "base64url");
  const ciphertext = Buffer.from(parts[2], "base64url");
  const authTag = Buffer.from(parts[3], "base64url");
  if (iv.length !== 12 || authTag.length !== 16 || ciphertext.length === 0) {
    return null;
  }

  try {
    const decipher = createDecipheriv("aes-256-gcm", secretKey, iv);
    decipher.setAAD(SESSION_AAD);
    decipher.setAuthTag(authTag);
    return Buffer.concat([
      decipher.update(ciphertext),
      decipher.final(),
    ]).toString("utf8");
  } catch {
    return null;
  }
}

function setSessionCookie(response, cookieName, sessionId, secureCookies) {
  const secure = secureCookies ? "; Secure" : "";
  response.setHeader(
    "Set-Cookie",
    `${cookieName}=${sessionId}; Path=/; HttpOnly; SameSite=Strict; Priority=High${secure}`,
  );
}

function clearSessionCookie(response, cookieName, secureCookies) {
  const secure = secureCookies ? "; Secure" : "";
  response.setHeader(
    "Set-Cookie",
    `${cookieName}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0; Priority=High${secure}`,
  );
}

function assertJsonRequest(request) {
  const contentType = request.headers["content-type"]
    ?.split(";", 1)[0]
    .trim()
    .toLowerCase();

  if (contentType !== "application/json") {
    throw new HttpError(415, "A solicitação precisa usar JSON.");
  }
}

function hasControlCharacters(value) {
  return [...value].some((character) => {
    const code = character.charCodeAt(0);
    return code < 32 || code === 127;
  });
}

export function createApiHandler({
  allowedOrigin,
  secureCookies,
  sessionSecret,
  sessionStore,
}) {
  if (!/^[a-f\d]{64}$/i.test(sessionSecret ?? "")) {
    throw new Error("SESSION_SECRET precisa conter 32 bytes em hexadecimal.");
  }

  if (
    !sessionStore ||
    typeof sessionStore.getSession !== "function" ||
    typeof sessionStore.setSession !== "function" ||
    typeof sessionStore.deleteSession !== "function" ||
    typeof sessionStore.incrementRateLimit !== "function"
  ) {
    throw new Error("A API precisa de um armazenamento de sessão.");
  }

  const secretKey = Buffer.from(sessionSecret, "hex");
  const cookieName = secureCookies ? SECURE_COOKIE_NAME : DEV_COOKIE_NAME;
  const expectedOrigins = new Set(
    (Array.isArray(allowedOrigin) ? allowedOrigin : [allowedOrigin]).map(
      (origin) => new URL(origin).origin,
    ),
  );

  const useStore = async (operation) => {
    try {
      return await operation();
    } catch {
      throw new HttpError(503, "Sessão temporariamente indisponível.");
    }
  };

  const loadSession = async (sessionId) => {
    const encryptedApiKey = await useStore(() =>
      sessionStore.getSession(sessionId),
    );
    if (typeof encryptedApiKey !== "string") return null;

    const apiKey = decryptApiKey(encryptedApiKey, secretKey);
    if (!apiKey) {
      await useStore(() => sessionStore.deleteSession(sessionId));
      return null;
    }

    return { apiKey, encryptedApiKey };
  };

  return async function handleApiRequest(request, response) {
    const pathname = request.url?.split("?")[0] ?? "/";
    if (pathname !== "/api" && !pathname.startsWith("/api/")) {
      return false;
    }

    try {
      if (request.method === "POST" || request.method === "DELETE") {
        if (!expectedOrigins.has(request.headers.origin)) {
          throw new HttpError(403, "Origem da solicitação não permitida.");
        }
      }

      if (pathname === "/api/session" && request.method === "GET") {
        const sessionId = readSessionId(request, cookieName);
        const session = sessionId ? await loadSession(sessionId) : null;

        if (sessionId && session) {
          await useStore(() =>
            sessionStore.setSession(sessionId, session.encryptedApiKey),
          );
        } else {
          if (sessionId) {
            await useStore(() => sessionStore.deleteSession(sessionId));
          }
          clearSessionCookie(response, cookieName, secureCookies);
        }

        sendJson(response, 200, { configured: Boolean(session) });
        return true;
      }

      if (pathname === "/api/session/key" && request.method === "POST") {
        assertJsonRequest(request);
        const body = await readJson(request);
        const apiKey =
          typeof body === "object" && body !== null && "apiKey" in body
            ? body.apiKey
            : null;

        if (
          typeof apiKey !== "string" ||
          !apiKey.trim() ||
          apiKey.length > 512 ||
          hasControlCharacters(apiKey)
        ) {
          throw new HttpError(400, "Informe uma chave de API válida.");
        }

        const previousSessionId = readSessionId(request, cookieName);
        const sessionId = randomBytes(32).toString("base64url");
        const encryptedApiKey = encryptApiKey(apiKey.trim(), secretKey);
        await useStore(() =>
          sessionStore.setSession(sessionId, encryptedApiKey),
        );

        if (previousSessionId) {
          await useStore(() => sessionStore.deleteSession(previousSessionId));
        }

        setSessionCookie(response, cookieName, sessionId, secureCookies);
        sendJson(response, 200, { configured: true });
        return true;
      }

      if (pathname === "/api/session" && request.method === "DELETE") {
        const sessionId = readSessionId(request, cookieName);
        if (sessionId) {
          await useStore(() => sessionStore.deleteSession(sessionId));
        }

        clearSessionCookie(response, cookieName, secureCookies);
        sendJson(response, 200, { configured: false });
        return true;
      }

      if (pathname === "/api/search" && request.method === "POST") {
        const sessionId = readSessionId(request, cookieName);
        const session = sessionId ? await loadSession(sessionId) : null;
        if (!sessionId || !session) {
          clearSessionCookie(response, cookieName, secureCookies);
          throw new HttpError(401, "Configure sua chave para esta sessão.");
        }

        assertJsonRequest(request);
        const body = await readJson(request);
        const name =
          typeof body === "object" && body !== null && "name" in body
            ? body.name
            : null;

        if (typeof name !== "string" || !name.trim() || name.length > 100) {
          throw new HttpError(400, "Informe um nome com até 100 caracteres.");
        }

        const requestCount = await useStore(() =>
          sessionStore.incrementRateLimit(sessionId),
        );
        if (requestCount > MAX_SEARCHES_PER_WINDOW) {
          throw new HttpError(
            429,
            "Limite de consultas atingido. Aguarde um minuto e tente novamente.",
          );
        }

        await useStore(() =>
          sessionStore.setSession(sessionId, session.encryptedApiKey),
        );
        setSessionCookie(response, cookieName, sessionId, secureCookies);

        try {
          const ai = new GoogleGenAI({ apiKey: session.apiKey });
          const result = await ai.models.generateContent({
            model: "gemini-2.5-pro",
            contents: `Em uma frase, explique o significado do nome ${name.trim()} e o que ele representa.`,
          });
          const meaning = result.text?.trim();

          if (!meaning) {
            throw new Error("Empty Gemini response");
          }

          sendJson(response, 200, { meaning });
        } catch {
          throw new HttpError(
            502,
            "Não foi possível consultar o Gemini. Verifique a chave, a cota e a conexão.",
          );
        }

        return true;
      }

      sendJson(response, 404, { error: "Endpoint não encontrado." });
      return true;
    } catch (error) {
      const status = error instanceof HttpError ? error.status : 500;
      const message =
        error instanceof HttpError
          ? error.message
          : "Erro interno ao processar a solicitação.";
      sendJson(response, status, { error: message });
      return true;
    }
  };
}
