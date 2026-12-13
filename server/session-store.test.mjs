import assert from "node:assert/strict";
import test from "node:test";
import { createSessionStore } from "./session-store.mjs";

test("uses shared Redis REST storage across store instances", async (t) => {
  const originalFetch = globalThis.fetch;
  const values = new Map();
  const expirations = new Map();

  globalThis.fetch = async (_url, options) => {
    const [operation, key, value, expiryMode, expirySeconds] = JSON.parse(
      options.body,
    );
    let result = "OK";

    if (operation === "SET") {
      assert.equal(expiryMode, "EX");
      expirations.set(key, expirySeconds);
      values.set(key, value);
    } else if (operation === "GET") {
      result = values.get(key) ?? null;
    } else if (operation === "DEL") {
      values.delete(key);
    } else if (operation === "INCR") {
      result = Number(values.get(key) ?? 0) + 1;
      values.set(key, result);
    } else if (operation === "EXPIRE") {
      expirations.set(key, value);
    } else {
      throw new Error("Unexpected Redis command");
    }

    return new Response(JSON.stringify({ result }), { status: 200 });
  };
  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  const options = {
    url: "https://kv.example.test",
    token: "test-token",
    requireRemote: true,
  };
  const firstInstance = createSessionStore(options);
  const secondInstance = createSessionStore(options);

  await firstInstance.setSession("session-id", "encrypted-api-key");
  assert.equal(await secondInstance.getSession("session-id"), "encrypted-api-key");
  assert.equal(await secondInstance.incrementRateLimit("session-id"), 1);
  assert.equal(await secondInstance.incrementRateLimit("session-id"), 2);
  assert.equal(expirations.get("significados:session:session-id"), 1800);
  assert.equal(expirations.get("significados:rate:session-id"), 60);

  await secondInstance.deleteSession("session-id");
  assert.equal(await firstInstance.getSession("session-id"), null);
  assert.equal(values.has("significados:rate:session-id"), false);
});

test("requires HTTPS and paired credentials for remote KV", () => {
  assert.throws(
    () =>
      createSessionStore({
        url: "http://kv.example.test",
        token: "test-token",
        requireRemote: true,
      }),
    /HTTPS/,
  );
  assert.throws(
    () =>
      createSessionStore({
        url: "https://kv.example.test",
        requireRemote: true,
      }),
    /definidos juntos/,
  );
});
