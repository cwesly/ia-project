import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { createApiHandler } from "./api.mjs";
import { createSessionStore } from "./session-store.mjs";

const isProduction = process.env.NODE_ENV === "production";
const port = Number(process.env.PORT ?? 3000);
const host = process.env.HOST ?? "127.0.0.1";
const configuredOrigin = process.env.APP_ORIGIN;
const sessionSecret = process.env.SESSION_SECRET;
const kvUrl =
  process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
const kvToken =
  process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;

if (!isProduction) {
  throw new Error("Defina NODE_ENV=production para iniciar o servidor.");
}

if (!configuredOrigin) {
  throw new Error("APP_ORIGIN deve ser configurado para produção.");
}

const appOrigin = new URL(
  configuredOrigin ?? `http://localhost:${port}`,
).origin;

if (!appOrigin.startsWith("https://")) {
  throw new Error("APP_ORIGIN precisa usar HTTPS em produção.");
}

if (!sessionSecret) {
  throw new Error("SESSION_SECRET deve ser configurado para produção.");
}

const sessionStore = createSessionStore({
  url: kvUrl,
  token: kvToken,
  requireRemote: true,
});

const distDirectory = resolve(
  fileURLToPath(new URL("../dist", import.meta.url)),
);
const handleApiRequest = createApiHandler({
  allowedOrigin: appOrigin,
  secureCookies: true,
  sessionSecret,
  sessionStore,
});

const contentTypes = new Map([
  [".css", "text/css; charset=utf-8"],
  [".html", "text/html; charset=utf-8"],
  [".ico", "image/x-icon"],
  [".jpeg", "image/jpeg"],
  [".jpg", "image/jpeg"],
  [".js", "text/javascript; charset=utf-8"],
  [".json", "application/json; charset=utf-8"],
  [".png", "image/png"],
  [".svg", "image/svg+xml"],
]);

function setSecurityHeaders(response) {
  response.setHeader("X-Content-Type-Options", "nosniff");
  response.setHeader("X-Frame-Options", "DENY");
  response.setHeader("Referrer-Policy", "no-referrer");
  response.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; connect-src 'self'; img-src 'self' data:; " +
      "style-src 'self'; script-src 'self'; object-src 'none'; " +
      "base-uri 'self'; frame-ancestors 'none'; form-action 'self'",
  );
  response.setHeader(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=()",
  );

  if (isProduction) {
    response.setHeader(
      "Strict-Transport-Security",
      "max-age=31536000",
    );
  }
}

async function serveFile(request, response) {
  let pathname;
  try {
    pathname = decodeURIComponent(
      new URL(request.url ?? "/", "http://localhost").pathname,
    );
  } catch {
    response.writeHead(400).end();
    return;
  }

  const requestedPath = resolve(distDirectory, `.${pathname}`);
  if (
    requestedPath !== distDirectory &&
    !requestedPath.startsWith(`${distDirectory}${sep}`)
  ) {
    response.writeHead(404).end();
    return;
  }

  let filePath = requestedPath;
  try {
    const fileInfo = await stat(filePath);
    if (fileInfo.isDirectory()) {
      filePath = join(filePath, "index.html");
    }
  } catch {
    if (pathname.startsWith("/assets/") || extname(pathname)) {
      response.writeHead(404).end();
      return;
    }
    filePath = join(distDirectory, "index.html");
  }

  try {
    const contents = await readFile(filePath);
    setSecurityHeaders(response);
    response.setHeader(
      "Content-Type",
      contentTypes.get(extname(filePath)) ?? "application/octet-stream",
    );
    response.setHeader(
      "Cache-Control",
      pathname.startsWith("/assets/")
        ? "public, max-age=31536000, immutable"
        : "no-cache",
    );
    response.writeHead(200);
    response.end(request.method === "HEAD" ? undefined : contents);
  } catch {
    response.writeHead(404).end();
  }
}

const server = createServer(async (request, response) => {
  setSecurityHeaders(response);

  if (await handleApiRequest(request, response)) {
    return;
  }

  if (request.method !== "GET" && request.method !== "HEAD") {
    response.writeHead(405, { Allow: "GET, HEAD" }).end();
    return;
  }

  await serveFile(request, response);
});

server.listen(port, host, () => {
  process.stdout.write(`Aplicação disponível em ${host}:${port}.\n`);
});
