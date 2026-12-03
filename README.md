# Vokki

**ideias · simples · sua**

Rede social web inspirada nas redes clássicas brasileiras: perfis, amigos, recados,
comunidades, galeria e espaços criativos (Rabisco, Realismo e Facetas).
Versão atual em **[vokki.vercel.app](https://vokki.vercel.app)**.

Este branch (`nextjs`) é a reescrita do app, que antes era um único `index.html`,
em **Next.js 15 (App Router)** com Server Components e Server Actions.

## O que mudou na reescrita

- **Segurança:** HTML de usuários passa por um sanitizador com lista de permissões
  (`sanitize-html`), não por expressões regulares. Links e imagens aceitam só
  `https`, e cores personalizadas são validadas.
- **Cadastro corrigido:** o perfil é criado no servidor com o nome informado no
  cadastro (ou o do Google). Nomes repetidos recebem um sufixo em vez de bloquear
  a conta.
- **Sessão no servidor:** autenticação do Supabase via cookies (`@supabase/ssr`),
  renovada no middleware. Páginas logadas são protegidas no servidor.
- **Uploads:** nomes únicos, checagem de tipo e tamanho (até 5 MB) e limpeza
  do arquivo quando o registro falha ou é excluído.
- **Navegação:** barra inferior no celular, busca com espera entre teclas,
  link "pular para o conteúdo", foco visível e respeito a "reduzir movimento".

## Tecnologias

| Camada | Uso |
|---|---|
| Next.js 15 + React 19 | App Router, Server Components, Server Actions |
| TypeScript | tipagem estrita, `npm run typecheck` |
| Supabase | Postgres com RLS, Auth (e-mail/senha e Google), Storage |
| Vercel | deploy de produção e pré-visualização por branch |

## Estrutura

```
src/
├── app/
│   ├── login/            entrar, criar conta, Google
│   ├── auth/             callback do OAuth e confirmação de e-mail
│   └── (app)/            páginas logadas (layout comum)
│       ├── inicio/       feed
│       ├── perfil/       meu perfil, perfil de outros, edição
│       ├── amigos/ recados/ galeria/ comunidades/
│       ├── rabisco/ realismo/ facetas/
│       └── jogos/ temas/
├── components/           navegação, avatar, editor, modais
├── lib/                  cliente Supabase, perfil, sanitização
└── middleware.ts         renova a sessão em cada requisição
```

## Rodando localmente

```bash
npm install
npm run dev        # http://localhost:3000
npm run typecheck
npm run build
```

O arquivo `.env` já traz a URL e a chave **pública** do Supabase (as mesmas que
o navegador recebe; quem protege os dados são as políticas RLS). Para usar outro
projeto, crie um `.env.local` a partir de `.env.local.example`.

## Roadmap

- [x] Fase 1: fundação, login, perfil, Facetas, galeria com comentários, temas
- [x] Fase 2: feed paginado, amigos (aceitar, recusar, cancelar, desfazer), recados e notificações
- [x] Fase 3: Comunidades (moderação, enquetes, eventos, regras e permissões) e Rodas (fóruns com hashtags, públicos ou por código)
- [x] Temas: 13 temas inspirados com arte original em CSS/SVG, salvos na conta, com pré-visualização ao vivo
