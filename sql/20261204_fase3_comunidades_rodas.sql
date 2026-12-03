-- Vokki — fase 3: Comunidades (moderação, enquetes, eventos) e Rodas (fóruns com hashtags)
-- Rodar MANUALMENTE no Supabase: SQL Editor → colar tudo → Run.
-- Só ACRESCENTA colunas, índices, regras e funções. Não apaga dados, exceto
-- linhas repetidas de membros de comunidade e votos repetidos (fica uma de cada).
-- Tudo numa transação: se algo falhar, nada muda.

begin;

-- 0) Conferência: o papel dos membros precisa ser texto -----------------------
do $$
declare t text;
begin
  select data_type into t from information_schema.columns
   where table_schema = 'public' and table_name = 'community_members' and column_name = 'role';
  if t not in ('text', 'character varying') then
    raise exception 'community_members.role é do tipo %, não texto. Me avise antes de continuar.', t;
  end if;
end $$;

-- 1) Comunidades: regras e permissões configuráveis ---------------------------
alter table public.communities
  add column if not exists rules          text not null default '',
  add column if not exists perm_topicos   text not null default 'membros',
  add column if not exists perm_enquetes  text not null default 'membros',
  add column if not exists perm_eventos   text not null default 'moderadores',
  add column if not exists perm_responder text not null default 'membros';

alter table public.communities drop constraint if exists communities_perms_check;
alter table public.communities add constraint communities_perms_check check (
  perm_topicos   in ('membros', 'moderadores') and
  perm_enquetes  in ('membros', 'moderadores') and
  perm_eventos   in ('membros', 'moderadores') and
  perm_responder in ('todos', 'membros', 'moderadores')
);

-- 2) Membros: novos papéis (moderador e banido) e uma linha por pessoa ---------
do $$
declare c record;
begin
  for c in select conname from pg_constraint
            where conrelid = 'public.community_members'::regclass and contype = 'c'
              and pg_get_constraintdef(oid) ilike '%role%'
  loop
    execute format('alter table public.community_members drop constraint %I', c.conname);
  end loop;
end $$;

alter table public.community_members add constraint community_members_role_check
  check (role in ('owner', 'moderator', 'member', 'pending', 'banned'));

delete from public.community_members m
using (
  select id, row_number() over (
    partition by community_id, user_id
    order by case role when 'owner' then 0 when 'moderator' then 1 when 'member' then 2
                       when 'banned' then 3 else 4 end, id
  ) as n
  from public.community_members
) d
where m.id = d.id and d.n > 1;

create unique index if not exists community_members_unico
  on public.community_members (community_id, user_id);

-- 3) Tópicos: fixar, trancar, enquete de múltipla escolha e prazo ------------
alter table public.community_topics
  add column if not exists is_pinned      boolean not null default false,
  add column if not exists is_locked      boolean not null default false,
  add column if not exists poll_multiple  boolean not null default false,
  add column if not exists poll_closes_at timestamptz;

delete from public.community_poll_votes v
using (
  select ctid as c, row_number() over (partition by option_id, user_id) as n
  from public.community_poll_votes
) d
where v.ctid = d.c and d.n > 1;

create unique index if not exists community_poll_votes_unico
  on public.community_poll_votes (option_id, user_id);

-- 4) Rodas (tabela topics): descrição, pública/privada e hashtags ------------
alter table public.topics
  add column if not exists description text    not null default '',
  add column if not exists is_public   boolean not null default false,
  add column if not exists tags        text[]  not null default '{}';

create index if not exists topics_tags_gin on public.topics using gin (tags);

-- Códigos repetidos ganham um código novo antes de ficarem únicos.
update public.topics t
   set code = upper(substr(md5(random()::text || t.id::text), 1, 6))
 where exists (select 1 from public.topics o where o.code = t.code and o.id::text < t.id::text);
create unique index if not exists topics_code_unico on public.topics (code);

-- Mensagens podem ser enviadas como você mesmo (sem personagem).
alter table public.messages alter column author_character_id drop not null;

-- Permissões extras para rodas públicas (somam às regras que já existem).
drop policy if exists "vokki_rodas_publicas_ler" on public.topics;
create policy "vokki_rodas_publicas_ler" on public.topics
  for select to authenticated using (is_public);

drop policy if exists "vokki_rodas_publicas_ler_msgs" on public.messages;
create policy "vokki_rodas_publicas_ler_msgs" on public.messages
  for select to authenticated
  using (exists (select 1 from public.topics t where t.id = topic_id and t.is_public));

drop policy if exists "vokki_rodas_publicas_escrever" on public.messages;
create policy "vokki_rodas_publicas_escrever" on public.messages
  for insert to authenticated
  with check (user_id = auth.uid()
              and exists (select 1 from public.topics t where t.id = topic_id and t.is_public));

-- 5) Funções com checagem de permissão no próprio banco ---------------------
-- (security definer: rodam com permissão elevada, mas cada uma confere quem chamou)

create or replace function public.vokki_papel(p_com public.communities.id%type, p_user uuid)
returns text language sql stable security definer set search_path = public as $$
  select case
    when exists (select 1 from communities c where c.id = p_com and c.creator_id = p_user) then 'owner'
    else (select role from community_members where community_id = p_com and user_id = p_user limit 1)
  end;
$$;

create or replace function public.vokki_entrar_comunidade(p_com public.communities.id%type)
returns text language plpgsql security definer set search_path = public as $$
declare v_priv text; v_papel text; v_novo text;
begin
  if auth.uid() is null then raise exception 'Sessão expirada.'; end if;
  select privacy into v_priv from communities where id = p_com;
  if v_priv is null then raise exception 'Comunidade não encontrada.'; end if;
  v_papel := vokki_papel(p_com, auth.uid());
  if v_papel = 'banned' then raise exception 'Você foi removido desta comunidade.'; end if;
  if v_papel is not null then return v_papel; end if;
  v_novo := case when v_priv = 'publica' then 'member' else 'pending' end;
  insert into community_members (community_id, user_id, role) values (p_com, auth.uid(), v_novo);
  return v_novo;
end $$;

create or replace function public.vokki_sair_comunidade(p_com public.communities.id%type)
returns void language plpgsql security definer set search_path = public as $$
begin
  if coalesce(vokki_papel(p_com, auth.uid()), '') = 'owner' then
    raise exception 'O dono não pode sair da própria comunidade.';
  end if;
  delete from community_members
   where community_id = p_com and user_id = auth.uid() and role in ('member', 'moderator', 'pending');
end $$;

create or replace function public.vokki_moderar_membro(p_com public.communities.id%type, p_user uuid, p_acao text)
returns void language plpgsql security definer set search_path = public as $$
declare eu text := coalesce(vokki_papel(p_com, auth.uid()), ''); alvo text := coalesce(vokki_papel(p_com, p_user), '');
begin
  if eu not in ('owner', 'moderator') then raise exception 'Sem permissão.'; end if;
  if alvo = 'owner' or p_user = auth.uid() then raise exception 'Ação não permitida.'; end if;
  if eu = 'moderator' and alvo = 'moderator' then raise exception 'Só o dono gerencia moderadores.'; end if;
  if p_acao in ('promover', 'rebaixar') and eu <> 'owner' then raise exception 'Só o dono gerencia moderadores.'; end if;

  if p_acao = 'aprovar' and alvo = 'pending' then
    update community_members set role = 'member' where community_id = p_com and user_id = p_user;
  elsif p_acao in ('recusar', 'remover', 'desbanir') then
    delete from community_members where community_id = p_com and user_id = p_user;
  elsif p_acao = 'banir' then
    insert into community_members (community_id, user_id, role) values (p_com, p_user, 'banned')
    on conflict (community_id, user_id) do update set role = 'banned';
  elsif p_acao = 'promover' and alvo = 'member' then
    update community_members set role = 'moderator' where community_id = p_com and user_id = p_user;
  elsif p_acao = 'rebaixar' and alvo = 'moderator' then
    update community_members set role = 'member' where community_id = p_com and user_id = p_user;
  else
    raise exception 'Ação inválida.';
  end if;
end $$;

create or replace function public.vokki_pode(p_com public.communities.id%type, p_regra text)
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(case
    when vokki_papel(p_com, auth.uid()) in ('banned', 'pending') then false
    when p_regra = 'moderadores' then vokki_papel(p_com, auth.uid()) in ('owner', 'moderator')
    when p_regra = 'membros'     then vokki_papel(p_com, auth.uid()) in ('owner', 'moderator', 'member')
    when p_regra = 'todos'       then (select privacy <> 'privada' from communities where id = p_com)
                                      or vokki_papel(p_com, auth.uid()) in ('owner', 'moderator', 'member')
    else false
  end, false);
$$;

create or replace function public.vokki_criar_topico(
  p_com public.communities.id%type, p_tipo text, p_titulo text, p_conteudo text,
  p_evento timestamptz, p_opcoes text[], p_multipla boolean, p_prazo timestamptz)
returns public.community_topics.id%type
language plpgsql security definer set search_path = public as $$
declare c communities%rowtype; v_id community_topics.id%type; v_op text;
begin
  select * into c from communities where id = p_com;
  if not found then raise exception 'Comunidade não encontrada.'; end if;
  if p_tipo not in ('topico', 'enquete', 'evento') then raise exception 'Tipo inválido.'; end if;
  if not vokki_pode(p_com, case p_tipo when 'topico' then c.perm_topicos
                                       when 'enquete' then c.perm_enquetes else c.perm_eventos end) then
    raise exception 'Você não tem permissão para criar isso aqui.';
  end if;
  if coalesce(trim(p_titulo), '') = '' then raise exception 'Dê um título.'; end if;
  if p_tipo = 'evento' and p_evento is null then raise exception 'Informe a data do evento.'; end if;
  if p_tipo = 'enquete' and coalesce(array_length(array_remove(p_opcoes, ''), 1), 0) < 2 then
    raise exception 'A enquete precisa de pelo menos 2 opções.';
  end if;

  insert into community_topics (community_id, user_id, title, content, type, event_date, poll_multiple, poll_closes_at)
  values (p_com, auth.uid(), left(trim(p_titulo), 200), coalesce(p_conteudo, ''), p_tipo,
          case when p_tipo = 'evento' then p_evento end,
          p_tipo = 'enquete' and coalesce(p_multipla, false),
          case when p_tipo = 'enquete' then p_prazo end)
  returning id into v_id;

  if p_tipo = 'enquete' then
    foreach v_op in array p_opcoes loop
      if trim(v_op) <> '' then
        insert into community_poll_options (topic_id, option_text) values (v_id, left(trim(v_op), 200));
      end if;
    end loop;
  end if;
  return v_id;
end $$;

create or replace function public.vokki_responder(p_topico public.community_topics.id%type, p_conteudo text)
returns void language plpgsql security definer set search_path = public as $$
declare t community_topics%rowtype; v_regra text;
begin
  select * into t from community_topics where id = p_topico;
  if not found then raise exception 'Tópico não encontrado.'; end if;
  if t.is_locked and coalesce(vokki_papel(t.community_id, auth.uid()), '') not in ('owner', 'moderator') then
    raise exception 'Este tópico está trancado.';
  end if;
  select perm_responder into v_regra from communities where id = t.community_id;
  if not vokki_pode(t.community_id, v_regra) then raise exception 'Você não pode responder aqui.'; end if;
  if coalesce(trim(p_conteudo), '') = '' then raise exception 'Escreva uma resposta.'; end if;
  insert into community_topic_replies (topic_id, user_id, content) values (p_topico, auth.uid(), p_conteudo);
end $$;

create or replace function public.vokki_moderar_topico(p_topico public.community_topics.id%type, p_acao text)
returns void language plpgsql security definer set search_path = public as $$
declare t community_topics%rowtype; mod boolean;
begin
  select * into t from community_topics where id = p_topico;
  if not found then raise exception 'Tópico não encontrado.'; end if;
  mod := coalesce(vokki_papel(t.community_id, auth.uid()), '') in ('owner', 'moderator');
  if p_acao = 'apagar' and (mod or t.user_id = auth.uid()) then
    delete from community_poll_votes where option_id in (select id from community_poll_options where topic_id = p_topico);
    delete from community_poll_options where topic_id = p_topico;
    delete from community_topic_replies where topic_id = p_topico;
    delete from community_topics where id = p_topico;
  elsif mod and p_acao in ('fixar', 'desafixar') then
    update community_topics set is_pinned = (p_acao = 'fixar') where id = p_topico;
  elsif mod and p_acao in ('trancar', 'destrancar') then
    update community_topics set is_locked = (p_acao = 'trancar') where id = p_topico;
  else
    raise exception 'Sem permissão.';
  end if;
end $$;

create or replace function public.vokki_apagar_resposta(p_resposta public.community_topic_replies.id%type)
returns void language plpgsql security definer set search_path = public as $$
declare r record;
begin
  select rp.user_id, tp.community_id into r
    from community_topic_replies rp join community_topics tp on tp.id = rp.topic_id
   where rp.id = p_resposta;
  if not found then raise exception 'Resposta não encontrada.'; end if;
  if r.user_id <> auth.uid() and coalesce(vokki_papel(r.community_id, auth.uid()), '') not in ('owner', 'moderator') then
    raise exception 'Sem permissão.';
  end if;
  delete from community_topic_replies where id = p_resposta;
end $$;

-- Votar de novo na mesma opção tira o voto. Em enquete de escolha única,
-- votar em outra opção troca o voto.
create or replace function public.vokki_votar(p_opcao public.community_poll_options.id%type)
returns void language plpgsql security definer set search_path = public as $$
declare t community_topics%rowtype;
begin
  select tp.* into t from community_topics tp
    join community_poll_options o on o.topic_id = tp.id where o.id = p_opcao;
  if not found then raise exception 'Opção não encontrada.'; end if;
  if t.poll_closes_at is not null and t.poll_closes_at < now() then raise exception 'Esta enquete já encerrou.'; end if;
  if not vokki_pode(t.community_id, 'membros') then raise exception 'Só membros votam.'; end if;

  if exists (select 1 from community_poll_votes where option_id = p_opcao and user_id = auth.uid()) then
    delete from community_poll_votes where option_id = p_opcao and user_id = auth.uid();
    return;
  end if;
  if not t.poll_multiple then
    delete from community_poll_votes
     where user_id = auth.uid()
       and option_id in (select id from community_poll_options where topic_id = t.id);
  end if;
  insert into community_poll_votes (option_id, user_id) values (p_opcao, auth.uid());
end $$;

-- Entrar numa roda privada pelo código.
create or replace function public.vokki_entrar_roda(p_codigo text)
returns public.topics.id%type language plpgsql security definer set search_path = public as $$
declare v_id topics.id%type;
begin
  if auth.uid() is null then raise exception 'Sessão expirada.'; end if;
  select id into v_id from topics where code = upper(trim(p_codigo));
  if v_id is null then raise exception 'Nenhuma roda com esse código.'; end if;
  execute format(
    'update public.profiles set joined_topics = array_append(coalesce(joined_topics, ''{}''), %L)
      where id = %L and not (%L = any(coalesce(joined_topics, ''{}'')))',
    v_id, auth.uid(), v_id);
  return v_id;
end $$;

-- Só usuários logados podem chamar as funções.
do $$
declare f text;
begin
  foreach f in array array['vokki_papel','vokki_entrar_comunidade','vokki_sair_comunidade',
    'vokki_moderar_membro','vokki_pode','vokki_criar_topico','vokki_responder',
    'vokki_moderar_topico','vokki_apagar_resposta','vokki_votar','vokki_entrar_roda'] loop
    execute (select string_agg(format('revoke all on function %s from public, anon; grant execute on function %s to authenticated;',
                                      p.oid::regprocedure, p.oid::regprocedure), ' ')
               from pg_proc p where p.proname = f and p.pronamespace = 'public'::regnamespace);
  end loop;
end $$;

commit;
