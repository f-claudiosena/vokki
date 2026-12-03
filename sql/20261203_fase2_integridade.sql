-- Vokki — fase 2: integridade dos dados
-- Rodar MANUALMENTE no Supabase: SQL Editor → colar tudo → Run.
-- (Fica fora de supabase/migrations de propósito, para não rodar sozinho no deploy.)
-- Tudo dentro de uma transação: se qualquer passo falhar, nada é alterado.

begin;

-- 1) Amizades ---------------------------------------------------------------
-- Remove pedidos para si mesmo (não deveriam existir).
delete from public.friends where requester_id = addressee_id;

-- Remove duplicatas: fica UMA linha por par de pessoas,
-- dando preferência à amizade já aceita e, depois, à mais antiga.
delete from public.friends f
using (
  select id,
         row_number() over (
           partition by least(requester_id, addressee_id), greatest(requester_id, addressee_id)
           order by (status = 'accepted') desc, created_at asc, id
         ) as n
  from public.friends
) d
where f.id = d.id and d.n > 1;

-- Impede duplicatas no futuro (em qualquer direção do pedido).
create unique index if not exists friends_par_unico
  on public.friends (least(requester_id, addressee_id), greatest(requester_id, addressee_id));

alter table public.friends drop constraint if exists friends_nao_si_mesmo;
alter table public.friends add constraint friends_nao_si_mesmo check (requester_id <> addressee_id);

-- 2) Reações ----------------------------------------------------------------
-- Uma reação de cada tipo por pessoa em cada post.
delete from public.reactions r
using (
  select id, row_number() over (partition by post_id, user_id, type order by id) as n
  from public.reactions
) d
where r.id = d.id and d.n > 1;

create unique index if not exists reactions_unica
  on public.reactions (post_id, user_id, type);

-- 3) Republicações ----------------------------------------------------------
-- Cada pessoa republica um mesmo post no máximo uma vez.
delete from public.posts p
using (
  select id, row_number() over (partition by user_id, parent_post_id order by created_at, id) as n
  from public.posts
  where parent_post_id is not null
) d
where p.id = d.id and d.n > 1;

create unique index if not exists posts_repost_unico
  on public.posts (user_id, parent_post_id)
  where parent_post_id is not null;

commit;

-- 4) Conferência das permissões (só leitura) ----------------------------------
-- Rode separado e me mande o resultado: serve para revisar as regras de acesso (RLS).
-- select schemaname, tablename, policyname, cmd, roles, qual, with_check
-- from pg_policies
-- where schemaname in ('public', 'storage')
-- order by schemaname, tablename, cmd;
