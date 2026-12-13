import { createApiHandler } from "./api.mjs";
import { createSessionStore } from "./session-store.mjs";

const vercelOrigin = process.env.VERCEL_URL
  ? `https://${process.env.VERCEL_URL.replace(/^https?:\/\//, "")}`
  : null;
const allowedOrigins = [process.env.APP_ORIGIN, vercelOrigin].filter(
  (origin) => typeof origin === "string" && origin.length > 0,
);

if (allowedOrigins.length === 0) {
  throw new Error("Configure APP_ORIGIN para validar a origem das funções.");
}

if (
  allowedOrigins.some((origin) => new URL(origin).protocol !== "https:")
) {
  throw new Error("As origens das funções devem usar HTTPS.");
}

const sessionStore = createSessionStore({
  url:
    process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL,
  token:
    process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN,
  requireRemote: true,
});

const handleApiRequest = createApiHandler({
  allowedOrigin: allowedOrigins,
  secureCookies: true,
  sessionSecret: process.env.SESSION_SECRET,
  sessionStore,
});

export async function handleVercelApi(request, response) {
  const handled = await handleApiRequest(request, response);

  if (!handled) {
    response.writeHead(404, {
      "Cache-Control": "no-store",
      "Content-Type": "application/json; charset=utf-8",
    });
    response.end(JSON.stringify({ error: "Endpoint não encontrado." }));
  }
}
