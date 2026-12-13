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
- Campo de senha para configurar sua chave Gemini nesta aba
- Integração direta com Gemini, sem backend, banco de dados ou variáveis de ambiente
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
3. Cole sua chave Gemini no campo no canto superior direito e clique em **Usar chave**.
4. Pesquise um nome. A chave ficará disponível até recarregar ou fechar a página.

Use **Limpar chave** para removê-la da memória da página.

## Chave da API e privacidade

Sua chave fica apenas na memória da aba, não é salva no navegador nem em um servidor, e é esquecida ao recarregar ou fechar a página. As consultas são enviadas diretamente do navegador ao Google Gemini. Como resultado, a chave fica visível para o próprio navegador e para extensões ou scripts executados na página. Use apenas uma chave sua e configure limites/restrições para ela no Google AI Studio.

### Executar em produção

Gere os arquivos estáticos com `npm run build` e publique a pasta `dist` (por exemplo, na Vercel). Não é necessário configurar servidor, banco de dados ou variáveis de ambiente. O usuário informa sua chave Gemini na própria página.

## Scripts disponíveis

- `npm run dev`: Inicia o servidor de desenvolvimento
- `npm run build`: Compila o projeto para produção (TypeScript + Vite)
- `npm run lint`: Executa a verificação de lint com ESLint
- `npm run preview`: Visualiza o build localmente; use apenas para testes

## Deploy na Vercel

O frontend Vite com Tailwind é compilado por `npm run build` em `dist`. A Vercel publica os arquivos estáticos e aplica os cabeçalhos de segurança definidos em `vercel.json`. Não são necessárias Vercel Functions, banco ou variáveis de ambiente.

## Estrutura do Projeto
```
src/
├── components/
│   ├── Button.tsx    # Componente de botão reutilizável
│   └── input.tsx     # Formulário de pesquisa
├── hooks/
│   └── useGeminiApi.ts # Cliente da API Gemini
├── App.tsx           # Componente principal
└── main.tsx         # Ponto de entrada da aplicação
```

## Detalhes Técnicos
- O navegador consulta diretamente a API Gemini usando a chave digitada pelo usuário.
- A chave não é salva em arquivo, armazenamento local ou variável de build.
- A chave permanece em memória até a página ser recarregada ou fechada.

## 🤝 Contribuindo

Contribuições são bem-vindas! Sinta-se à vontade para abrir uma issue ou enviar um pull request.

## 📄 Licença

Este projeto está sob a licença MIT. Veja o arquivo LICENSE para mais detalhes.

## Status do Projeto
Em desenvolvimento ativo. Contribuições são bem-vindas!
