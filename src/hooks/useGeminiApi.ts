import { useCallback, useRef, useState } from "react";

const useGeminiApi = () => {
  const [meaning, setMeaning] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const latestRequest = useRef(0);

  const search = useCallback(async (name: string) => {
    const normalizedName = name.trim();

    if (!normalizedName) {
      return;
    }

    const requestId = ++latestRequest.current;
    setLoading(true);
    setError(null);
    setMeaning(null);

    try {
      const response = await fetch("/api/search", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: normalizedName }),
      });
      const payload: unknown = await response.json();

      if (!response.ok) {
        const message =
          typeof payload === "object" &&
          payload !== null &&
          "error" in payload &&
          typeof payload.error === "string"
            ? payload.error
            : "Não foi possível consultar o significado.";
        throw new Error(message);
      }

      const result =
        typeof payload === "object" &&
        payload !== null &&
        "meaning" in payload &&
        typeof payload.meaning === "string"
          ? payload.meaning.trim()
          : "";

      if (!result) {
        throw new Error("A API não retornou um significado.");
      }

      if (requestId === latestRequest.current) {
        setMeaning(result);
      }
    } catch (error: unknown) {
      if (requestId === latestRequest.current) {
        setError(
          error instanceof Error
            ? error.message
            : "Ocorreu um erro desconhecido ao buscar o significado.",
        );
      }
    } finally {
      if (requestId === latestRequest.current) {
        setLoading(false);
      }
    }
  }, []);

  return { meaning, loading, error, search };
};

export default useGeminiApi;

