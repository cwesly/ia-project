import { useState, type FormEvent } from "react";
import useGeminiApi from "../hooks/useGeminiApi";
import Button from "./Button";

interface InputProps {
  apiKey: string;
  apiKeyConfigured: boolean;
}

const Input = ({ apiKey, apiKeyConfigured }: InputProps) => {
  const [name, setName] = useState("");
  const { meaning, loading, error, search } = useGeminiApi();

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void search(apiKey, name);
  };

  return (
    <section className="w-full" aria-label="Pesquisa de significado">
      <form
        className="flex flex-col gap-2 rounded-[24px] border border-white/90 bg-white/80 p-2.5 shadow-[0_24px_70px_-30px_rgba(54,36,99,0.28)] backdrop-blur-xl transition focus-within:border-violet-200 sm:flex-row sm:items-center"
        onSubmit={handleSubmit}
      >
        <label className="sr-only" htmlFor="name-input">
          Nome para pesquisar
        </label>
        <div className="relative flex-1">
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-slate-400"
          >
            <circle
              cx="10.8"
              cy="10.8"
              r="6.8"
              stroke="currentColor"
              strokeWidth="1.7"
            />
            <path
              d="m16 16 4.5 4.5"
              stroke="currentColor"
              strokeLinecap="round"
              strokeWidth="1.7"
            />
          </svg>
          <input
            id="name-input"
            className="h-14 w-full rounded-[17px] border border-transparent bg-transparent pl-12 pr-4 text-base text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-violet-200 focus:bg-white focus:ring-4 focus:ring-violet-50 disabled:cursor-wait disabled:opacity-60"
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
            disabled={loading}
            maxLength={100}
            autoComplete="off"
            placeholder="Digite um nome..."
            required
          />
        </div>
        <Button
          type="submit"
          disabled={loading || !apiKeyConfigured}
          className="inline-flex min-h-14 shrink-0 items-center justify-center gap-2 rounded-[17px] bg-slate-900 px-6 text-sm font-semibold text-white shadow-lg shadow-slate-900/15 transition hover:-translate-y-0.5 hover:bg-violet-700 hover:shadow-violet-700/20 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-violet-200 disabled:translate-y-0 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:shadow-none"
        >
          <span>{loading ? "Buscando..." : "Descobrir significado"}</span>
          {!loading && (
            <svg
              aria-hidden="true"
              viewBox="0 0 20 20"
              fill="none"
              className="size-4"
            >
              <path
                d="M3.5 10h12m0 0-5-5m5 5-5 5"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.7"
              />
            </svg>
          )}
        </Button>
      </form>

      <div className="mt-3" aria-live="polite" aria-busy={loading}>
        {loading && (
          <p className="inline-flex items-center gap-2 text-sm font-medium text-violet-700">
            <span className="size-4 animate-spin rounded-full border-2 border-violet-200 border-t-violet-700" />
            Buscando a história desse nome...
          </p>
        )}
        {error && (
          <div
            className="mx-auto flex w-full max-w-xl items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-left text-sm leading-5 text-rose-700"
            role="alert"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 20 20"
              fill="none"
              className="mt-0.5 size-4 shrink-0"
            >
              <circle
                cx="10"
                cy="10"
                r="7.25"
                stroke="currentColor"
                strokeWidth="1.5"
              />
              <path
                d="M10 6.5v4m0 2.8h.01"
                stroke="currentColor"
                strokeLinecap="round"
                strokeWidth="1.7"
              />
            </svg>
            <p className="min-w-0 flex-1 break-words [overflow-wrap:anywhere]">
              {error}
            </p>
          </div>
        )}
      </div>

      {meaning && (
        <article className="mt-3 rounded-3xl border border-violet-100 bg-white/85 p-4 text-left shadow-[0_24px_70px_-35px_rgba(54,36,99,0.3)] backdrop-blur sm:p-6">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-violet-700">
            <svg
              aria-hidden="true"
              viewBox="0 0 20 20"
              fill="currentColor"
              className="size-4"
            >
              <path d="m10 1.5 1.7 5.3L17 8.5l-5.3 1.7L10 15.5l-1.7-5.3L3 8.5l5.3-1.7L10 1.5Z" />
            </svg>
            Significado
          </div>
          <p className="mt-2 text-base leading-7 text-slate-700 sm:text-lg sm:leading-8">
            {meaning}
          </p>
          <p className="mt-3 border-t border-slate-100 pt-3 text-xs leading-relaxed text-slate-400">
            Conteúdo gerado por inteligência artificial. As origens e
            interpretações podem variar conforme a cultura.
          </p>
        </article>
      )}

      {!apiKeyConfigured && (
        <p className="mt-3 text-xs text-slate-500">
          Configure sua chave Gemini no painel acima para começar.
        </p>
      )}
    </section>
  );
};

export default Input;
