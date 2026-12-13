import assert from "node:assert/strict";
import { createServer } from "node:http";
import test from "node:test";
import { createApiHandler } from "./api.mjs";
import { createSessionStore } from "./session-store.mjs";

async function withApiServer(callback) {
  const allowedOrigin = "https://app.example.test";
  const sessionStore = createSessionStore();
  const options = {
    allowedOrigin,
    secureCookies: true,
    sessionSecret: "a".repeat(64),
    sessionStore,
  };
  const handler = createApiHandler(options);
  const coldStartHandler = createApiHandler(options);
  const server = createServer((request, response) => {
    const requestHandler = request.url?.startsWith("/api/session/key")
      ? handler
      : coldStartHandler;
    void requestHandler(request, response).then((handled) => {
      if (!handled) response.writeHead(404).end();
    });
  });

  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  const baseUrl = `http://127.0.0.1:${address.port}`;

  try {
    await callback({ allowedOrigin, baseUrl, sessionStore });
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
}

test("keeps the submitted key out of the cookie and supports cold starts", async () => {
  await withApiServer(async ({ allowedOrigin, baseUrl, sessionStore }) => {
    const apiKey = "dummy-test-key-not-a-real-credential";
    const saveResponse = await fetch(`${baseUrl}/api/session/key`, {
      method: "POST",
      headers: {
        Origin: allowedOrigin,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ apiKey }),
    });

    assert.equal(saveResponse.status, 200);
    assert.deepEqual(await saveResponse.json(), { configured: true });

    const setCookie = saveResponse.headers.get("set-cookie");
    assert.ok(setCookie?.startsWith("__Host-ia_session="));
    assert.match(setCookie, /HttpOnly/);
    assert.match(setCookie, /SameSite=Strict/);
    assert.match(setCookie, /Secure/);
    assert.doesNotMatch(setCookie, /Max-Age/);
    assert.ok(!setCookie.includes(apiKey));

    const cookie = setCookie.split(";", 1)[0];
    const sessionId = cookie.split("=", 2)[1];
    const encryptedApiKey = await sessionStore.getSession(sessionId);
    assert.ok(typeof encryptedApiKey === "string");
    assert.ok(!encryptedApiKey.includes(apiKey));

    const sessionResponse = await fetch(`${baseUrl}/api/session`, {
      headers: { Cookie: cookie },
    });
    assert.deepEqual(await sessionResponse.json(), { configured: true });
  });
});

test("rejects cross-origin key submission", async () => {
  await withApiServer(async ({ baseUrl }) => {
    const response = await fetch(`${baseUrl}/api/session/key`, {
      method: "POST",
      headers: {
        Origin: "https://attacker.example",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ apiKey: "dummy-test-key" }),
    });

    assert.equal(response.status, 403);
  });
});

test("removes the key and expires the session cookie", async () => {
  await withApiServer(async ({ allowedOrigin, baseUrl }) => {
    const saveResponse = await fetch(`${baseUrl}/api/session/key`, {
      method: "POST",
      headers: {
        Origin: allowedOrigin,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ apiKey: "dummy-test-key" }),
    });
    const cookie = saveResponse.headers.get("set-cookie").split(";", 1)[0];

    const clearResponse = await fetch(`${baseUrl}/api/session`, {
      method: "DELETE",
      headers: { Origin: allowedOrigin, Cookie: cookie },
    });

    assert.deepEqual(await clearResponse.json(), { configured: false });
    assert.match(clearResponse.headers.get("set-cookie"), /Max-Age=0/);

    const sessionResponse = await fetch(`${baseUrl}/api/session`, {
      headers: { Cookie: cookie },
    });
    assert.deepEqual(await sessionResponse.json(), { configured: false });
  });
});

test("requires a 32-byte session encryption secret", () => {
  assert.throws(
    () =>
      createApiHandler({
        allowedOrigin: "https://app.example.test",
        secureCookies: true,
        sessionSecret: "too-short",
        sessionStore: createSessionStore(),
      }),
    /SESSION_SECRET/,
  );
});

test("does not allow searches without a configured session", async () => {
  await withApiServer(async ({ allowedOrigin, baseUrl }) => {
    const response = await fetch(`${baseUrl}/api/search`, {
      method: "POST",
      headers: {
        Origin: allowedOrigin,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ name: "Ana" }),
    });

    assert.equal(response.status, 401);
  });
});
