# APROV — Web

A APROV é uma plataforma de avaliação de produtos e serviços com gamificação.
O cliente avalia pelo aplicativo e ganha recompensas; a empresa parceira
acompanha as avaliações e configura suas moedas por aqui.

Este repositório contém o **web**, exclusivo para empresas parceiras e para a
administração da plataforma: a área pública, com o cadastro da empresa, o
login e a recuperação de senha; o painel da empresa, com visão geral,
catálogo, moedas, cupons e loja virtual; e o painel do Master, com a busca de
contas, as filas de denúncias e o suporte. Os dados vêm da API
(`aprov_backend`); o aplicativo do cliente está em `aprov_mobile`.

Em produção, o web roda na Vercel: `https://aprov-web.vercel.app`.

## Tecnologias

- React com Vite
- TypeScript
- Tailwind CSS
- React Router
- TanStack Query, para os dados da API
- Recharts, para os gráficos dos painéis
- Lucide (ícones)

## Estrutura de pastas

```
src/
  api/          chamadas à API, uma por assunto
  queries/      consultas e atualizações com o TanStack Query
  components/   componentes reutilizáveis
  layouts/      molduras da área pública e dos painéis
  screens/      uma pasta por área (Public, Company, Master), uma tela por arquivo
  navigation/   rotas e a trava por perfil
  store/        estado do navegador
  mocks/        dados fixos que ficam no próprio web, como a lista de municípios
  theme/        cores, tipografia e espaçamento
  assets/       logo e imagens do Maurício
```

## Como rodar

A API (`aprov_backend`) precisa estar ligada em `http://127.0.0.1:8001`. O
Vite repassa `/api` e `/sanctum` para ela, então o web não precisa de `.env`.

```bash
npm install
npm run dev
```

Depois, abra `http://localhost:5173`. As contas de teste da empresa e do
Master estão no README do `aprov_backend`.

O manual completo, com a instalação das três partes, a implantação na AWS e a
execução, vai junto com a ERS do projeto.

## Padrões do repositório

**Branches:** `APV<número>-descricao-curta`, criadas a partir da `main`.

**Commits:** padrão Conventional Commits, em português.

| Tipo       | Uso                                          |
|------------|----------------------------------------------|
| `feat`     | nova funcionalidade                          |
| `fix`      | correção de bug                              |
| `refactor` | mudança de código sem alterar comportamento  |
| `style`    | ajuste visual ou de formatação               |
| `docs`     | documentação                                 |
| `chore`    | configuração, dependências, tarefas gerais   |

**Estilo:** só os tokens de `src/theme/theme.css`. Valores entre colchetes,
como `p-[13px]`, não são usados.
