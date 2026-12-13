import { useCallback, useRef, useState } from "react";
import { GoogleGenAI } from "@google/genai";

const useGeminiApi = () => {
  const [meaning, setMeaning] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const latestRequest = useRef(0);

  const search = useCallback(async (apiKey: string, name: string) => {
    const normalizedName = name.trim();

    if (!normalizedName) {
      return;
    }

    if (!apiKey.trim()) {
      setError("Configure sua chave Gemini para fazer uma consulta.");
      return;
    }

    const requestId = ++latestRequest.current;
    setLoading(true);
    setError(null);
    setMeaning(null);

    try {
      const ai = new GoogleGenAI({ apiKey: apiKey.trim() });
      const response = await ai.models.generateContent({
        model: "gemini-3.8-flash",
        contents: `Em uma frase, explique o significado do nome ${normalizedName} e o que ele representa.`,
      });
      const result = response.text?.trim() ?? "";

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
            : "Não foi possível consultar o Gemini. Verifique a chave e tente novamente.",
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

