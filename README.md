# Significados - Consultor de significados

Este é um projeto React com TypeScript que permite consultar o significado de nomes utilizando a API do Google Gemini.

## Tecnologias Utilizadas
- React 18.3
- TypeScript
- Vite
- Tailwind CSS 4
- Google GenAI SDK (Gemini API)

## Funcionalidades
- Interface de usuário com campo de entrada para nomes
- Campo de senha para configurar a chave Gemini por sessão
- Integração com Gemini feita pelo backend, sem enviar a chave nas consultas do navegador
- Feedback visual durante o carregamento
- Exibição do significado pesquisado e tratamento de erros

## Como Executar

### Pré-requisitos
- Node.js (versão recomendada: 18.x ou superior)
- npm ou yarn
- Chave de API do Google Gemini

### Instalação

1. Clone o repositório:
```bash
git clone [url-do-repositorio]
cd ia-project
```

2. Instale as dependências:
```bash
npm install
# ou
yarn install
```

### Desenvolvimento

1. Inicie o servidor de desenvolvimento:
```bash
npm run dev
# ou
yarn dev
```
2. Abra o endereço exibido no terminal.
3. Cole a chave Gemini no campo no canto superior direito e clique em **Usar nesta sessão**.
4. Pesquise um nome. A chave não precisa ser digitada novamente enquanto a sessão do servidor estiver ativa.

Use **Limpar chave da sessão** para removê-la imediatamente do servidor.

## Chave da API e privacidade

A chave é enviada uma vez ao backend e criptografada com AES-256-GCM antes de ser guardada no KV. O navegador recebe somente um identificador aleatório em cookie `HttpOnly`, `SameSite=Strict` e, em produção, `Secure` com prefixo `__Host-`. O cookie não contém a chave e o JavaScript do frontend não consegue lê-lo. As buscas seguintes enviam apenas o nome.

As sessões expiram após 30 minutos sem atividade; **Limpar chave da sessão** apaga a sessão do KV e invalida o cookie. A API valida a origem das operações que alteram a sessão, limita as consultas a 20 por minuto por sessão e não registra a chave nem a inclui nas respostas de erro. O valor `SESSION_SECRET` é usado somente no backend e nunca deve ter o prefixo `VITE_`.

A chave ainda passa pelo navegador no momento da digitação e do envio inicial. HTTPS protege o transporte até o backend, mas não protege contra extensões maliciosas, scripts executados na página ou um dispositivo comprometido. Configure também a plataforma para não registrar corpos de requisição. Se o KV ficar indisponível, a API falha de forma fechada e não consulta o Gemini.

### Executar em produção

1. Gere os arquivos estáticos com `npm run build`.
2. Configure `APP_ORIGIN`, `SESSION_SECRET`, `KV_REST_API_URL` e `KV_REST_API_TOKEN`.
3. Execute o servidor Node por trás de um proxy TLS, servindo frontend e API na mesma origem:

```bash
NODE_ENV=production \
APP_ORIGIN=https://seu-dominio.example \
SESSION_SECRET=$(openssl rand -hex 32) \
npm start
```

`SESSION_SECRET` deve ser uma chave hexadecimal de 64 caracteres e precisa permanecer estável entre instâncias. `APP_ORIGIN` deve ser a origem HTTPS pública exata. O servidor só inicia com essas variáveis e com o KV configurado; por padrão, escuta apenas em `127.0.0.1`. Em contêineres com proxy em outro contêiner, defina `HOST=0.0.0.0` e mantenha a porta do Node restrita à rede privada. Não exponha o servidor diretamente à internet sem TLS.

## Scripts disponíveis

- `npm run dev`: Inicia o servidor de desenvolvimento
- `npm run build`: Compila o projeto para produção (TypeScript + Vite)
- `npm run lint`: Executa a verificação de lint com ESLint
- `npm test`: Executa testes da API de sessão, sem usar uma chave real
- `npm run preview`: Visualiza o build localmente; use apenas para testes
- `npm start`: Inicia o servidor de produção e a API de sessão; requer as variáveis de produção acima

## Deploy na Vercel

O frontend Vite com Tailwind é compilado por `npm run build` em `dist`. O arquivo `vercel.json` configura a saída, os cabeçalhos de segurança e o limite de execução das funções. As rotas em `api/` são implantadas como Vercel Functions.

Antes do primeiro deploy:

1. Crie/conecte um armazenamento compatível com Redis REST (Vercel KV ou Upstash) e configure `KV_REST_API_URL` e `KV_REST_API_TOKEN` nos ambientes de produção e preview da Vercel.
2. Gere um segredo com `openssl rand -hex 32` e salve-o como `SESSION_SECRET` nas variáveis de ambiente da Vercel. Não o adicione ao repositório nem use o prefixo `VITE_`.
3. Configure `APP_ORIGIN` com a origem HTTPS pública de produção, por exemplo `https://seu-projeto.vercel.app`. As URLs de preview são aceitas via `VERCEL_URL`.
4. Faça um novo deploy para disponibilizar as variáveis às funções.

O KV compartilhado mantém as sessões consistentes entre invocações serverless; a chave é criptografada antes de ser gravada e o TTL é de 30 minutos. Não é necessário iniciar `server/index.mjs` na Vercel.

## Estrutura do Projeto
```
src/
├── components/
│   ├── Button.tsx    # Componente de botão reutilizável
│   └── input.tsx     # Formulário de pesquisa
├── hooks/
│   └── useGeminiApi.ts # Cliente da API de sessão
├── App.tsx           # Componente principal
└── main.tsx         # Ponto de entrada da aplicação
server/
├── api.mjs           # Rotas e integração Gemini
├── session-store.mjs # Adaptador KV REST e fallback local
├── vercel-handler.mjs # Configuração compartilhada das funções Vercel
├── index.mjs         # Servidor de produção e arquivos estáticos
└── api.test.mjs      # Testes da API de sessão
api/
├── session.mjs       # Estado da sessão
├── session/key.mjs   # Configuração da chave
└── search.mjs        # Consulta ao Gemini
```

## Detalhes Técnicos
- O frontend acessa a API na mesma origem; a chave não é incluída no bundle do Vite.
- A rota `/api/session/key` cria uma sessão e `/api/search` consulta o Gemini no backend.
- A chave é criptografada com `SESSION_SECRET` antes de ser gravada no KV; cookies contêm apenas o ID aleatório da sessão.
- O KV REST é compartilhado entre instâncias e aplica TTL à sessão e ao limite de consultas.
- Não configure a chave Gemini em arquivo `.env` nem como variável de build.

## 🤝 Contribuindo

Contribuições são bem-vindas! Sinta-se à vontade para abrir uma issue ou enviar um pull request.

## 📄 Licença

Este projeto está sob a licença MIT. Veja o arquivo LICENSE para mais detalhes.

## Status do Projeto
Em desenvolvimento ativo. Contribuições são bem-vindas!
