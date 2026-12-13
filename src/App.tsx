import { useRef, useState, type FormEvent } from "react";
import Button from "./components/Button";
import Input from "./components/input";
import "./style.css";

function App() {
  const apiKeyInputRef = useRef<HTMLInputElement>(null);
  const [apiKey, setApiKey] = useState("");
  const [apiKeyConfigured, setApiKeyConfigured] = useState(false);
  const [keyMessage, setKeyMessage] = useState("Cole sua chave para começar.");
  const [keyMessageIsError, setKeyMessageIsError] = useState(false);

  const handleSaveKey = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const enteredApiKey = apiKeyInputRef.current?.value.trim() ?? "";

    if (!enteredApiKey) {
      setKeyMessage("Informe uma chave de API.");
      setKeyMessageIsError(true);
      return;
    }

    setApiKey(enteredApiKey);
    setApiKeyConfigured(true);
    setKeyMessageIsError(false);
    setKeyMessage("Chave ativa nesta aba até você recarregar a página.");
    if (apiKeyInputRef.current) {
      apiKeyInputRef.current.value = "";
    }
  };

  const handleClearKey = () => {
    setApiKey("");
    setApiKeyConfigured(false);
    setKeyMessage("Chave removida desta aba.");
    setKeyMessageIsError(false);
    if (apiKeyInputRef.current) {
      apiKeyInputRef.current.value = "";
    }
  };

  return (
    <div className="relative isolate min-h-svh overflow-hidden bg-[#f8f7f4] text-slate-900">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="absolute -left-36 -top-40 h-[28rem] w-[28rem] rounded-full bg-violet-200/45 blur-3xl" />
        <div className="absolute -right-36 top-40 h-[30rem] w-[30rem] rounded-full bg-amber-100/70 blur-3xl" />
        <div className="absolute bottom-[-18rem] left-1/3 h-[30rem] w-[30rem] rounded-full bg-rose-100/60 blur-3xl" />
      </div>

      <div className="relative z-10 mx-auto flex min-h-svh w-full max-w-[1440px] flex-col px-5 sm:px-8 lg:px-12">
        <header className="app-header flex flex-col gap-4 py-4 lg:flex-row lg:items-center lg:justify-between lg:py-5">
          <a
            className="group flex w-fit items-center gap-3"
            href="/"
            aria-label="Significados, início"
          >
            <span className="flex size-12 items-center justify-center rounded-2xl bg-slate-900 text-white shadow-lg shadow-slate-900/15 transition-transform group-hover:-rotate-3">
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                className="size-6"
              >
                <path
                  d="M12 2.75 14.2 9.8l7.05 2.2-7.05 2.2L12 21.25 9.8 14.2l-7.05-2.2L9.8 9.8 12 2.75Z"
                  stroke="currentColor"
                  strokeLinejoin="round"
                  strokeWidth="1.6"
                />
                <path
                  d="m19 2 .8 2.2L22 5l-2.2.8L19 8l-.8-2.2L16 5l2.2-.8L19 2Z"
                  fill="currentColor"
                />
              </svg>
            </span>
            <span>
              <span className="block text-lg font-bold tracking-tight text-slate-900">
                significados
                <span className="text-violet-600">.</span>
              </span>
              <span className="block text-xs font-medium tracking-wide text-slate-500">
                NOMES, ORIGENS E HISTÓRIAS
              </span>
            </span>
          </a>

          <section
            aria-label="Configuração da chave Gemini"
            className="w-full max-w-md rounded-3xl border border-white/80 bg-white/75 p-4 shadow-xl shadow-slate-900/[0.06] backdrop-blur-xl sm:p-5"
          >
            <div className="mb-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex size-10 items-center justify-center rounded-xl bg-violet-100 text-violet-700">
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    fill="none"
                    className="size-5"
                  >
                    <path
                      d="M7.5 14.5a4.5 4.5 0 1 1 3.95-2.34L21 12v4h-3v3h-4v-3h-2.55a4.49 4.49 0 0 1-3.95-1.5Z"
                      stroke="currentColor"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="1.7"
                    />
                    <circle cx="7.5" cy="10" r="1" fill="currentColor" />
                  </svg>
                </span>
                <span>
                  <span className="block text-sm font-semibold text-slate-900">
                    Sua chave Gemini
                  </span>
                  <span className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500">
                    <span
                      className={`size-1.5 rounded-full ${
                        apiKeyConfigured
                          ? "bg-emerald-500"
                          : keyMessageIsError
                            ? "bg-rose-500"
                            : "bg-amber-400"
                      }`}
                    />
                    {keyMessage}
                  </span>
                </span>
              </div>
              {apiKeyConfigured && (
                <span className="shrink-0 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
                  ATIVA
                </span>
              )}
            </div>

            <form
              className="flex flex-col gap-2 sm:flex-row"
              onSubmit={handleSaveKey}
            >
              <label className="sr-only" htmlFor="gemini-api-key">
                Chave da API Gemini
              </label>
              <input
                id="gemini-api-key"
                className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white/80 px-3.5 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-violet-400 focus:ring-4 focus:ring-violet-100 disabled:cursor-wait disabled:bg-slate-50"
                type="password"
                ref={apiKeyInputRef}
                autoComplete="off"
                spellCheck={false}
                aria-describedby="api-key-note"
                placeholder={
                  apiKeyConfigured ? "Substituir chave..." : "Cole sua chave aqui"
                }
                required
              />
              <Button
                type="submit"
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-3 text-sm font-semibold text-white shadow-md shadow-violet-600/20 transition hover:bg-violet-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-violet-200 disabled:cursor-wait disabled:opacity-60"
              >
                Usar chave
              </Button>
            </form>

            <p
              id="api-key-note"
              className="mt-3 text-xs leading-relaxed text-slate-500"
            >
              A chave fica na memória desta aba e é enviada diretamente ao Gemini. Ela será esquecida ao recarregar a página.
            </p>

            {apiKeyConfigured && (
              <button
                type="button"
                onClick={handleClearKey}
                className="mt-2 text-xs font-semibold text-slate-500 underline decoration-slate-300 underline-offset-4 transition hover:text-rose-600 hover:decoration-rose-300 disabled:cursor-wait disabled:opacity-60"
              >
                Limpar chave
              </button>
            )}
          </section>
        </header>

        <main className="app-main flex flex-1 items-center justify-center py-8 sm:py-10 lg:py-12">
          <div className="w-full max-w-4xl text-center">
            <div className="app-hero-badge mx-auto inline-flex items-center gap-2 rounded-full border border-violet-200/80 bg-white/70 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-violet-700 shadow-sm shadow-violet-900/[0.03]">
              <svg
                aria-hidden="true"
                viewBox="0 0 20 20"
                fill="currentColor"
                className="size-4"
              >
                <path d="m10 1.5 1.7 5.3L17 8.5l-5.3 1.7L10 15.5l-1.7-5.3L3 8.5l5.3-1.7L10 1.5Z" />
                <path d="m16.5 12 .8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2Z" />
              </svg>
              Um nome pode contar muito
            </div>

            <h1 className="app-hero-title mx-auto mt-5 max-w-4xl font-serif text-4xl font-medium leading-[1.08] tracking-[-0.045em] text-slate-900 sm:text-5xl md:text-6xl">
              Descubra a história
              <span className="block bg-gradient-to-r from-violet-700 via-fuchsia-700 to-rose-600 bg-clip-text pb-2 text-transparent">
                por trás de um nome.
              </span>
            </h1>
            <p className="app-hero-copy mx-auto mt-4 max-w-2xl text-sm leading-6 text-slate-600 sm:text-base sm:leading-7">
              Explore significados, origens e simbolismos. Talvez você encontre
              algo novo até no nome que já conhece.
            </p>

            <div className="app-search mx-auto mt-6 w-full max-w-2xl">
              <Input apiKey={apiKey} apiKeyConfigured={apiKeyConfigured} />
            </div>

            <div className="app-features mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs font-medium uppercase tracking-[0.13em] text-slate-400">
              <span>Origens</span>
              <span aria-hidden="true" className="size-1 rounded-full bg-violet-300" />
              <span>Significados</span>
              <span aria-hidden="true" className="size-1 rounded-full bg-violet-300" />
              <span>Simbolismos</span>
            </div>
          </div>
        </main>

        <footer className="app-footer flex flex-col items-center justify-between gap-2 border-t border-slate-200/70 py-3 text-center text-xs text-slate-500 sm:flex-row sm:text-left">
          <span>
            Feito para descobrir as pequenas histórias que nos acompanham.
          </span>
          <span className="inline-flex items-center gap-1.5">
            <svg
              aria-hidden="true"
              viewBox="0 0 20 20"
              fill="none"
              className="size-4 text-violet-600"
            >
              <path
                d="M10 2.25 16 4.5v4.75c0 3.65-2.55 6.7-6 8.5-3.45-1.8-6-4.85-6-8.5V4.5l6-2.25Z"
                stroke="currentColor"
                strokeLinejoin="round"
                strokeWidth="1.4"
              />
              <path
                d="m7.5 9.8 1.65 1.65 3.45-3.6"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.4"
              />
            </svg>
            Chave mantida nesta aba
          </span>
        </footer>
      </div>
    </div>
  );
}

export default App;
