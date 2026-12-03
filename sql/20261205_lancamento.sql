-- Vokki — lançamento: denúncias, bloqueios, moderação do site, exclusão de conta
-- e mensagens das Rodas em tempo real.
-- Rodar MANUALMENTE no Supabase: SQL Editor → colar tudo → Run.
-- Só ACRESCENTA tabelas, regras e funções. Não apaga nem altera dados existentes.
-- Tudo numa transação: se algo falhar, nada muda.

begin;

-- 1) Administradores do site --------------------------------------------------
-- Sem políticas de leitura: só as funções abaixo consultam esta tabela.
create table if not exists public.vokki_admins (
  user_id uuid primary key references public.profiles(id) on delete cascade
);
alter table public.vokki_admins enable row level security;

create or replace function public.vokki_eh_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from vokki_admins where user_id = auth.uid());
$$;

-- 2) Denúncias ----------------------------------------------------------------
create table if not exists public.denuncias (
  id            uuid primary key default gen_random_uuid(),
  autor_id      uuid default auth.uid() references public.profiles(id) on delete set null,
  tipo          text not null check (tipo in ('post','comentario','recado','mensagem','imagem',
                  'comentario_imagem','topico','resposta','perfil','roda','comunidade')),
  alvo_id       text not null check (length(alvo_id) <= 64),
  alvo_usuario  uuid references public.profiles(id) on delete set null,
  motivo        text not null check (motivo in ('menor','sexual','intimo','odio','assedio',
                  'dados','golpe','violencia','spam','outro')),
  detalhe       text not null default '' check (length(detalhe) <= 1000),
  trecho        text not null default '' check (length(trecho) <= 600),
  imagem        text check (imagem is null or length(imagem) <= 500),
  status        text not null default 'aberta' check (status in ('aberta','resolvida','descartada')),
  created_at    timestamptz not null default now(),
  resolvida_em  timestamptz
);
-- Uma denúncia aberta por pessoa para o mesmo conteúdo (evita enxurrada).
create unique index if not exists denuncias_uma_por_alvo
  on public.denuncias (autor_id, tipo, alvo_id) where status = 'aberta';
create index if not exists denuncias_abertas on public.denuncias (created_at) where status = 'aberta';

alter table public.denuncias enable row level security;
drop policy if exists "denuncia: criar a sua" on public.denuncias;
create policy "denuncia: criar a sua" on public.denuncias
  for insert to authenticated with check (autor_id = auth.uid() and status = 'aberta');
drop policy if exists "denuncia: ver as suas" on public.denuncias;
create policy "denuncia: ver as suas" on public.denuncias
  for select to authenticated using (autor_id = auth.uid());

-- 3) Bloqueios ----------------------------------------------------------------
create table if not exists public.bloqueios (
  quem       uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  bloqueado  uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (quem, bloqueado),
  check (quem <> bloqueado)
);
alter table public.bloqueios enable row level security;
drop policy if exists "bloqueio: ver os seus" on public.bloqueios;
create policy "bloqueio: ver os seus" on public.bloqueios
  for select to authenticated using (quem = auth.uid());
drop policy if exists "bloqueio: criar" on public.bloqueios;
create policy "bloqueio: criar" on public.bloqueios
  for insert to authenticated with check (quem = auth.uid());
drop policy if exists "bloqueio: desfazer" on public.bloqueios;
create policy "bloqueio: desfazer" on public.bloqueios
  for delete to authenticated using (quem = auth.uid());

-- Existe bloqueio entre duas pessoas, em qualquer sentido?
create or replace function public.vokki_bloqueio_entre(a uuid, b uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from bloqueios
                  where (quem = a and bloqueado = b) or (quem = b and bloqueado = a));
$$;

-- Regras RESTRITIVAS: valem junto com as que já existem (todas precisam passar).
-- Com bloqueio, não dá para mandar recado, pedir amizade ou comentar no conteúdo da outra pessoa.
drop policy if exists "bloqueio: sem recado" on public.recados;
create policy "bloqueio: sem recado" on public.recados as restrictive
  for insert to authenticated with check (not public.vokki_bloqueio_entre(sender_id, receiver_id));

drop policy if exists "bloqueio: sem pedido" on public.friends;
create policy "bloqueio: sem pedido" on public.friends as restrictive
  for insert to authenticated with check (not public.vokki_bloqueio_entre(requester_id, addressee_id));

drop policy if exists "bloqueio: sem comentario" on public.comments;
create policy "bloqueio: sem comentario" on public.comments as restrictive
  for insert to authenticated with check (
    not public.vokki_bloqueio_entre(user_id, (select p.user_id from public.posts p where p.id = post_id)));

drop policy if exists "bloqueio: sem comentario na imagem" on public.gallery_comments;
create policy "bloqueio: sem comentario na imagem" on public.gallery_comments as restrictive
  for insert to authenticated with check (
    not public.vokki_bloqueio_entre(user_id, (select g.user_id from public.gallery_items g where g.id = gallery_item_id)));

-- 4) Moderação do site (só administradores) -----------------------------------
create or replace function public.vokki_admin_denuncias(p_status text default 'aberta')
returns setof public.denuncias language plpgsql stable security definer set search_path = public as $$
begin
  if not vokki_eh_admin() then raise exception 'Sem permissão.' using errcode = '42501'; end if;
  return query select * from denuncias where status = p_status order by created_at desc limit 200;
end $$;

create or replace function public.vokki_admin_fechar(p_id uuid, p_status text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not vokki_eh_admin() then raise exception 'Sem permissão.' using errcode = '42501'; end if;
  if p_status not in ('resolvida', 'descartada') then raise exception 'Status inválido.'; end if;
  update denuncias set status = p_status, resolvida_em = now() where id = p_id;
end $$;

-- Remove o conteúdo denunciado (e o que depende dele). O arquivo de imagem, se houver,
-- é apagado pelo app com a permissão de administrador no Storage (item 6).
create or replace function public.vokki_admin_remover(p_tipo text, p_id text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not vokki_eh_admin() then raise exception 'Sem permissão.' using errcode = '42501'; end if;
  case p_tipo
    when 'post' then
      -- O post e as repostagens dele
      create temp table _alvo on commit drop as
        with recursive arvore as (
          select id from posts where id::text = p_id
          union select p.id from posts p join arvore a on p.parent_post_id = a.id)
        select id from arvore;
      delete from reactions where post_id in (select id from _alvo);
      delete from comments where post_id in (select id from _alvo);
      update posts set parent_post_id = null where id in (select id from _alvo);
      delete from posts where id in (select id from _alvo);
      drop table _alvo;
    when 'comentario'        then delete from comments where id::text = p_id;
    when 'recado'            then delete from recados where id::text = p_id;
    when 'mensagem'          then delete from messages where id::text = p_id;
    when 'comentario_imagem' then delete from gallery_comments where id::text = p_id;
    when 'imagem' then
      delete from gallery_comments where gallery_item_id::text = p_id;
      delete from gallery_items where id::text = p_id;
    when 'resposta'          then delete from community_topic_replies where id::text = p_id;
    when 'topico' then
      delete from community_poll_votes where option_id in
        (select id from community_poll_options where topic_id::text = p_id);
      delete from community_poll_options where topic_id::text = p_id;
      delete from community_topic_replies where topic_id::text = p_id;
      delete from community_topics where id::text = p_id;
    when 'roda' then
      delete from messages where topic_id::text = p_id;
      delete from topics where id::text = p_id;
    else raise exception 'Tipo não removível: %', p_tipo;
  end case;
end $$;

-- Suspende a conta: o login para de funcionar e as sessões abertas caem
-- (o acesso já aberto expira em até 1 hora).
create or replace function public.vokki_admin_suspender(p_user uuid, p_dias int)
returns void language plpgsql security definer set search_path = public, auth as $$
begin
  if not vokki_eh_admin() then raise exception 'Sem permissão.' using errcode = '42501'; end if;
  if p_user = auth.uid() then raise exception 'Você não pode suspender a si mesmo.'; end if;
  if p_dias is null or p_dias < 1 or p_dias > 36500 then raise exception 'Prazo inválido.'; end if;
  update auth.users set banned_until = now() + make_interval(days => p_dias) where id = p_user;
  delete from auth.sessions where user_id = p_user;
end $$;

-- 5) Excluir a própria conta (LGPD) --------------------------------------------
-- Apaga o conteúdo da pessoa e o que depende dele. Comunidades que ela criou passam
-- para um moderador (ou o membro mais antigo); sem ninguém, a comunidade é apagada.
create or replace function public.vokki_apagar_comunidade(p_com public.communities.id%type)
returns void language plpgsql security definer set search_path = public as $$
begin
  delete from community_poll_votes where option_id in (select o.id from community_poll_options o
    join community_topics t on t.id = o.topic_id where t.community_id = p_com);
  delete from community_poll_options where topic_id in (select id from community_topics where community_id = p_com);
  delete from community_topic_replies where topic_id in (select id from community_topics where community_id = p_com);
  delete from community_topics where community_id = p_com;
  delete from community_members where community_id = p_com;
  delete from communities where id = p_com;
end $$;
revoke all on function public.vokki_apagar_comunidade(public.communities.id%type) from public, anon, authenticated;

-- Com p_simular = true, faz tudo e desfaz no fim (o app testa antes de apagar as imagens).
drop function if exists public.vokki_excluir_minha_conta();
create or replace function public.vokki_excluir_minha_conta(p_simular boolean default false)
returns void language plpgsql security definer set search_path = public, auth as $$
declare
  eu uuid := auth.uid();
  c record;
  sucessor uuid;
begin
  if eu is null then raise exception 'Sessão expirada.'; end if;

  -- Posts (e repostagens deles), reações e comentários
  create temp table _posts on commit drop as
    with recursive arvore as (
      select id from posts where user_id = eu
      union select p.id from posts p join arvore a on p.parent_post_id = a.id)
    select id from arvore;
  delete from reactions where user_id = eu or post_id in (select id from _posts);
  delete from comments  where user_id = eu or post_id in (select id from _posts);
  update posts set parent_post_id = null where id in (select id from _posts);
  delete from posts where id in (select id from _posts);
  drop table _posts;

  -- Galeria, recados, amizades, bloqueios
  delete from gallery_comments where user_id = eu
    or gallery_item_id in (select id from gallery_items where user_id = eu);
  delete from gallery_items where user_id = eu;
  delete from recados where sender_id = eu or receiver_id = eu;
  delete from friends where requester_id = eu or addressee_id = eu;
  delete from bloqueios where quem = eu or bloqueado = eu;

  -- Comunidades criadas pela pessoa: passa adiante ou apaga
  for c in select id from communities where creator_id = eu loop
    sucessor := null;
    select user_id into sucessor from community_members
     where community_id = c.id and user_id <> eu and role in ('moderator', 'member')
     order by (role = 'moderator') desc, id limit 1;
    if sucessor is null then
      perform vokki_apagar_comunidade(c.id);
    else
      update communities set creator_id = sucessor where id = c.id;
      update community_members set role = 'owner' where community_id = c.id and user_id = sucessor;
    end if;
  end loop;

  -- Participação em outras comunidades
  delete from community_poll_votes where user_id = eu;
  delete from community_poll_votes where option_id in (select o.id from community_poll_options o
    join community_topics t on t.id = o.topic_id where t.user_id = eu);
  delete from community_poll_options where topic_id in (select id from community_topics where user_id = eu);
  delete from community_topic_replies where user_id = eu
    or topic_id in (select id from community_topics where user_id = eu);
  delete from community_topics where user_id = eu;
  delete from community_members where user_id = eu;

  -- Rodas criadas pela pessoa e mensagens dela; depois as Facetas
  delete from messages where user_id = eu or topic_id in (select id from topics where user_id = eu);
  delete from topics where user_id = eu;
  delete from facetas where user_id = eu;

  -- Tabelas opcionais (podem não existir em todos os bancos)
  if to_regclass('public.realismo') is not null then execute 'delete from public.realismo where user_id = $1' using eu; end if;
  if to_regclass('public.game_scores') is not null then execute 'delete from public.game_scores where user_id = $1' using eu; end if;

  delete from vokki_admins where user_id = eu;
  delete from profiles where id = eu;
  delete from auth.users where id = eu;
  if p_simular then raise exception 'simulacao_ok'; end if;
end $$;

-- 6) Storage: administradores podem apagar imagens denunciadas -----------------
drop policy if exists "vokki: admin apaga imagens" on storage.objects;
create policy "vokki: admin apaga imagens" on storage.objects
  for delete to authenticated using (bucket_id in ('gallery', 'avatars') and public.vokki_eh_admin());

-- 7) Rodas em tempo real --------------------------------------------------------
-- O navegador recebe as mensagens novas na hora (respeitando o RLS de messages),
-- em vez de recarregar a página a cada 15 segundos.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (select 1 from pg_publication_tables
                      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'messages') then
    alter publication supabase_realtime add table public.messages;
  end if;
end $$;

-- Só usuários logados podem chamar as funções.
do $$
declare f text;
begin
  foreach f in array array['vokki_eh_admin','vokki_bloqueio_entre','vokki_admin_denuncias','vokki_admin_fechar',
    'vokki_admin_remover','vokki_admin_suspender','vokki_excluir_minha_conta'] loop
    execute (select string_agg(format('revoke all on function %s from public, anon; grant execute on function %s to authenticated;',
                                      p.oid::regprocedure, p.oid::regprocedure), ' ')
               from pg_proc p where p.proname = f and p.pronamespace = 'public'::regnamespace);
  end loop;
end $$;

commit;
