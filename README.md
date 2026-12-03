# Vokki

**ideias · simples · sua**

[![SQL](https://github.com/f-claudiosena/vokki/actions/workflows/sql.yml/badge.svg)](https://github.com/f-claudiosena/vokki/actions/workflows/sql.yml)

Rede social web inspirada nas redes clássicas brasileiras: perfis, amigos, recados,
comunidades com moderação, fóruns com hashtags, galeria e temas.
No ar em **[vokki.vercel.app](https://vokki.vercel.app)**.

O app começou como um único `index.html` e foi reescrito em **Next.js 15
(App Router)** com Server Components, Server Actions e Supabase.

## Funcionalidades

- **Feed** paginado com publicações, reações, comentários e repostagens.
- **Amigos:** pedir, aceitar, recusar, cancelar e desfazer amizade.
- **Recados** no perfil, com abas de recebidos e enviados, e **notificações**.
- **Comunidades:** papéis de dono, moderador, membro e banido; regras;
  permissões configuráveis para criar tópicos, enquetes, eventos e responder;
  tópicos fixados e trancados; **enquetes** de escolha única ou múltipla com prazo.
- **Rodas:** mini-fóruns com **hashtags**, públicos ou privados (entrada por código).
- **Galeria** com comentários e lightbox. Imagens são reduzidas no navegador antes do envio.
- **Facetas:** personagens e perfis alternativos.
- **Temas:** 13 temas com arte original em CSS/SVG, pré-visualização ao vivo
  e tema salvo na conta (vale em qualquer aparelho), além de cores personalizadas.
- **Segurança e LGPD:** maiores de 18 anos, aceite versionado dos Termos e da Política de
  Privacidade, **denúncias** em qualquer conteúdo com painel de moderação (remover, suspender,
  banir), **bloqueio** de usuários garantido no banco, **baixar meus dados** e **excluir conta**.
- **Rodas em tempo real** (Supabase Realtime), sem recarregar a página.
- **Backup diário criptografado** (AES-256) pelo GitHub Actions, ver [docs/BACKUP.md](docs/BACKUP.md).
- Login por e-mail/senha ou Google.

## Arquitetura

```
Navegador ──► Vercel (Next.js 15)
               ├─ Server Components: leitura no servidor, já com a sessão
               ├─ Server Actions: escrita (posts, recados, moderação…)
               └─ middleware: renova a sessão do Supabase em cookies
                     │
                     ▼
               Supabase
               ├─ Postgres com RLS em todas as tabelas
               ├─ funções RPC security definer (vokki_*) para regras de moderação
               ├─ Auth (e-mail e Google)
               └─ Storage (imagens)
```

Decisões principais:

- **Segurança no banco, não só na tela.** Regras de comunidade (quem modera, quem
  pode votar, banimentos) ficam em funções SQL `security definer` chamadas por RPC,
  com `grant` só para usuários autenticados. A interface apenas reflete o que o
  banco permite.
- **HTML de usuários sanitizado** com lista de permissões (`sanitize-html`, só no
  servidor). Links e imagens aceitam só `https`; cores personalizadas são validadas.
- **SQL testado em CI.** O workflow `sql.yml` sobe um Postgres, aplica um esquema
  simulado e as migrações de `sql/`, e roda cenários de permissão
  (`sql/teste/cenarios.sql`): pendente não modera, banido não volta, moderador não bane o dono, voto
  único por enquete etc.
- **Bloqueio com políticas restritivas.** Recados, pedidos de amizade e comentários
  ganham uma política `as restrictive` que se soma às existentes: com bloqueio, o
  banco recusa a escrita, mesmo que alguém chame a API diretamente.
- **Exclusão de conta com ensaio.** A função roda primeiro em modo simulação (faz tudo
  e desfaz); só se der certo o app apaga as imagens e executa de verdade.
- **Migrações manuais.** Os scripts ficam em `sql/` e são revisados antes de rodar
  no projeto de produção.

## Tecnologias

| Camada | Uso |
|---|---|
| Next.js 15 + React 19 | App Router, Server Components, Server Actions |
| TypeScript | tipagem estrita, `npm run typecheck` |
| Supabase | Postgres com RLS e RPC, Auth (e-mail/senha e Google), Storage |
| GitHub Actions | testes das migrações SQL em Postgres real |
| Vercel | produção a partir de `main` e pré-visualização por branch |

## Estrutura

```
src/
├── app/
│   ├── login/            entrar, criar conta, Google
│   ├── auth/             callback do OAuth e confirmação de e-mail
│   └── (app)/            páginas logadas (layout comum)
│       ├── inicio/       feed
│       ├── perfil/       meu perfil, perfil de outros, edição
│       ├── amigos/  recados/  notificacoes/  galeria/
│       ├── comunidades/  rodas/  facetas/
│       ├── conta/  admin/  jogos/  temas/
│   ├── termos/  privacidade/  bem-vindo/
├── components/           navegação, editor, post, temas, modais
├── lib/                  clientes Supabase, permissões, temas, sanitização
└── middleware.ts         renova a sessão em cada requisição
sql/                      migrações (executadas manualmente) e testes
```

## Rodando localmente

```bash
npm install
npm run dev        # http://localhost:3000
npm run typecheck
npm run build
```

O arquivo `.env` traz só a URL e a chave **pública** do Supabase (as mesmas que
o navegador recebe; quem protege os dados são as políticas RLS). Para usar outro
projeto, crie um `.env.local` a partir de `.env.local.example`.

## Roadmap

- [x] Fase 1: fundação, login, perfil, Facetas, galeria com comentários
- [x] Fase 2: feed paginado, amigos, recados e notificações
- [x] Fase 3: Comunidades (moderação, enquetes, eventos, regras e permissões) e Rodas (fóruns com hashtags)
- [x] Temas: 13 temas inspirados com arte original, salvos na conta
- [x] Lançamento: termos e privacidade (LGPD), 18+, denúncias, bloqueios, moderação, exportar e excluir conta
- [x] Backup diário criptografado e Rodas em tempo real
- [ ] Captcha no cadastro e e-mail próprio (SMTP)
- [ ] Fundo de tema com imagem própria
