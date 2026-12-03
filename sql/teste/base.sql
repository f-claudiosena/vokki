-- Réplica mínima do banco do Vokki (só as colunas que o app usa) + um "auth" no estilo Supabase.
-- Serve para testar os scripts de sql/ antes de rodá-los no projeto de verdade.
create extension if not exists pgcrypto;
create schema if not exists auth;
create or replace function auth.uid() returns uuid language sql stable as
  $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated; end if;
end $$;

create table profiles (id uuid primary key, name text unique, bio text default '', avatar_url text,
  joined_topics uuid[] default '{}', profile_display text, last_seen timestamptz, created_at timestamptz default now());
create table friends (id uuid primary key default gen_random_uuid(), requester_id uuid references profiles,
  addressee_id uuid references profiles, status text, created_at timestamptz default now());
create table posts (id uuid primary key default gen_random_uuid(), user_id uuid references profiles, content text,
  image_url text, parent_post_id uuid references posts, created_at timestamptz default now());
create table reactions (id uuid primary key default gen_random_uuid(), post_id uuid references posts,
  user_id uuid references profiles, type text, created_at timestamptz default now());
create table communities (id uuid primary key default gen_random_uuid(), creator_id uuid references profiles, name text,
  cover_url text, background_url text, description text, is_adult boolean default false,
  privacy text default 'publica', theme_color text, created_at timestamptz default now());
create table community_members (id uuid primary key default gen_random_uuid(), community_id uuid references communities,
  user_id uuid references profiles, role text check (role in ('owner', 'member', 'pending')));
create table community_topics (id uuid primary key default gen_random_uuid(), community_id uuid references communities,
  user_id uuid references profiles, title text, content text, type text, event_date timestamptz, created_at timestamptz default now());
create table community_topic_replies (id uuid primary key default gen_random_uuid(), topic_id uuid references community_topics,
  user_id uuid references profiles, content text, created_at timestamptz default now());
create table community_poll_options (id uuid primary key default gen_random_uuid(), topic_id uuid references community_topics, option_text text);
create table community_poll_votes (option_id uuid references community_poll_options, user_id uuid references profiles);
create table topics (id uuid primary key default gen_random_uuid(), user_id uuid references profiles, title text, code text,
  created_at timestamptz default now());
create table facetas (id uuid primary key default gen_random_uuid(), user_id uuid references profiles, name text, image_url text,
  created_at timestamptz default now());
create table messages (id uuid primary key default gen_random_uuid(), topic_id uuid references topics, user_id uuid references profiles,
  author_character_id uuid not null references facetas, content text, created_at timestamptz default now());
create table comments (id uuid primary key default gen_random_uuid(), post_id uuid references posts,
  user_id uuid references profiles, content text, created_at timestamptz default now());
create table recados (id uuid primary key default gen_random_uuid(), sender_id uuid references profiles,
  receiver_id uuid references profiles, content text, created_at timestamptz default now());
create table gallery_items (id uuid primary key default gen_random_uuid(), user_id uuid references profiles,
  image_url text, description text, created_at timestamptz default now());
create table gallery_comments (id uuid primary key default gen_random_uuid(), gallery_item_id uuid references gallery_items,
  user_id uuid references profiles, content text, created_at timestamptz default now());
create table realismo (id uuid primary key default gen_random_uuid(), user_id uuid references profiles, name text,
  image_url text, created_at timestamptz default now());
alter table topics enable row level security;
alter table messages enable row level security;
alter table recados enable row level security;
alter table friends enable row level security;
alter table comments enable row level security;
alter table gallery_comments enable row level security;
-- Regras permissivas parecidas com as do projeto (as restritivas do lançamento somam a estas).
create policy "recado" on recados for all to authenticated using (true) with check (sender_id = auth.uid());
create policy "pedido" on friends for all to authenticated using (true) with check (requester_id = auth.uid());
create policy "comentario" on comments for all to authenticated using (true) with check (user_id = auth.uid());
create policy "comentario imagem" on gallery_comments for all to authenticated using (true) with check (user_id = auth.uid());

-- Pedaços do Supabase que os scripts usam: usuários, sessões, Storage e Realtime.
create table auth.users (id uuid primary key, banned_until timestamptz);
create table auth.sessions (id uuid primary key default gen_random_uuid(), user_id uuid references auth.users on delete cascade);
create schema if not exists storage;
create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text);
alter table storage.objects enable row level security;
create publication supabase_realtime;
grant usage on schema public, auth, storage to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
alter default privileges in schema public grant select, insert, update, delete on tables to authenticated;
insert into auth.users (id) select id from (values ('00000000-0000-0000-0000-00000000000a'::uuid),
  ('00000000-0000-0000-0000-00000000000b'), ('00000000-0000-0000-0000-00000000000c'), ('00000000-0000-0000-0000-00000000000d')) v(id);

-- Dados com as duplicatas que os scripts devem limpar.
insert into profiles (id, name) values
  ('00000000-0000-0000-0000-00000000000a', 'Ana'),
  ('00000000-0000-0000-0000-00000000000b', 'Beto'),
  ('00000000-0000-0000-0000-00000000000c', 'Caio'),
  ('00000000-0000-0000-0000-00000000000d', 'Duda');
insert into friends (requester_id, addressee_id, status, created_at) values
  ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000b', 'pending', now() - interval '2 day'),
  ('00000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-00000000000a', 'accepted', now() - interval '1 day'),
  ('00000000-0000-0000-0000-00000000000c', '00000000-0000-0000-0000-00000000000c', 'pending', now());
insert into posts (id, user_id, content) values ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000a', 'oi');
insert into posts (user_id, parent_post_id) values
  ('00000000-0000-0000-0000-00000000000b', '10000000-0000-0000-0000-000000000001'),
  ('00000000-0000-0000-0000-00000000000b', '10000000-0000-0000-0000-000000000001');
insert into reactions (post_id, user_id, type) values
  ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000b', 'like'),
  ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000b', 'like');
insert into communities (id, creator_id, name, privacy) values
  ('20000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000a', 'Cinema', 'moderada');
insert into community_members (community_id, user_id, role) values
  ('20000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000a', 'owner'),
  ('20000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000b', 'member'),
  ('20000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000b', 'member');
insert into topics (user_id, title, code) values
  ('00000000-0000-0000-0000-00000000000a', 'RP antigo', 'ABC123'),
  ('00000000-0000-0000-0000-00000000000b', 'Outro RP', 'ABC123');
