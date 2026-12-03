# Vokki

**ideias · simples · sua**

Rede social web inspirada nas redes clássicas brasileiras, com perfis, amigos, recados, comunidades e galeria. Publicada em **[vokki.vercel.app](https://vokki.vercel.app)**.

## Funcionalidades

- **Autenticação** por e-mail e senha ou com conta Google (OAuth)
- **Perfis** e lista de **amigos**
- **Recados** e mensagens entre usuários
- **Comunidades** com tópicos, respostas e **enquetes** com votação
- **Galeria** de imagens com comentários
- **Posts** com reações e comentários
- **Temas**: Rabisco, Realismo e Facetas
- **Busca** de pessoas e conteúdos

## Tecnologias

- HTML, CSS e JavaScript puro (sem framework), em uma única página
- [Supabase](https://supabase.com): autenticação (e-mail e Google) e banco PostgreSQL
- Vercel para hospedagem

## Arquitetura

O front-end conversa direto com o Supabase pelo `supabase-js`. Os dados ficam em tabelas PostgreSQL (`profiles`, `friends`, `recados`, `communities`, `community_topics`, `gallery_items`, `posts`, entre outras). A chave usada no navegador é a chave pública (*publishable*) do Supabase; o controle de acesso é feito por políticas de **Row Level Security** no banco.

## Como rodar localmente

Não há etapa de build. Basta servir a pasta:

```bash
python -m http.server 8000
# abra http://localhost:8000
```
