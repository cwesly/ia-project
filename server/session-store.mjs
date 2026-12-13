const SESSION_TTL_SECONDS = 30 * 60;
const RATE_LIMIT_WINDOW_SECONDS = 60;

export function createSessionStore({
  url,
  token,
  requireRemote = false,
} = {}) {
  if (Boolean(url) !== Boolean(token)) {
    throw new Error("KV_REST_API_URL e KV_REST_API_TOKEN devem ser definidos juntos.");
  }

  if (!url && requireRemote) {
    throw new Error("Configure KV_REST_API_URL e KV_REST_API_TOKEN.");
  }

  const sessions = new Map();
  const rateLimits = new Map();

  if (url) {
    if (new URL(url).protocol !== "https:") {
      throw new Error("O armazenamento KV precisa usar HTTPS.");
    }

    const command = async (...args) => {
      try {
        const response = await fetch(url, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(args),
          cache: "no-store",
        });

        if (!response.ok) {
          throw new Error("KV request failed");
        }

        const result = await response.json();
        if (result.error) {
          throw new Error("KV command failed");
        }

        return result.result;
      } catch {
        throw new Error("O armazenamento da sessão está indisponível.");
      }
    };

    return {
      async getSession(sessionId) {
        return command("GET", `significados:session:${sessionId}`);
      },
      async setSession(sessionId, encryptedApiKey) {
        return command(
          "SET",
          `significados:session:${sessionId}`,
          encryptedApiKey,
          "EX",
          SESSION_TTL_SECONDS,
        );
      },
      async deleteSession(sessionId) {
        await command("DEL", `significados:session:${sessionId}`);
        await command("DEL", `significados:rate:${sessionId}`);
      },
      async incrementRateLimit(sessionId) {
        const key = `significados:rate:${sessionId}`;
        const count = Number(await command("INCR", key));
        await command("EXPIRE", key, RATE_LIMIT_WINDOW_SECONDS);
        return count;
      },
    };
  }

  return {
    async getSession(sessionId) {
      const session = sessions.get(sessionId);
      if (!session || session.expiresAt <= Date.now()) {
        sessions.delete(sessionId);
        return null;
      }
      return session.encryptedApiKey;
    },
    async setSession(sessionId, encryptedApiKey) {
      sessions.set(sessionId, {
        encryptedApiKey,
        expiresAt: Date.now() + SESSION_TTL_SECONDS * 1000,
      });
    },
    async deleteSession(sessionId) {
      sessions.delete(sessionId);
      rateLimits.delete(sessionId);
    },
    async incrementRateLimit(sessionId) {
      const now = Date.now();
      const bucket = rateLimits.get(sessionId);
      if (!bucket || bucket.expiresAt <= now) {
        rateLimits.set(sessionId, { count: 1, expiresAt: now + 60_000 });
        return 1;
      }
      bucket.count += 1;
      return bucket.count;
    },
  };
}
