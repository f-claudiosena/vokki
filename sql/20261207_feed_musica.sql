-- Vokki — feed com "Em alta" e música nos posts.
-- * posts.visibilidade: 'amigos' (padrão, como sempre foi) ou 'publico'.
--   Só posts públicos podem aparecer no "Em alta" para quem não é amigo do autor.
-- * posts.musica: nome, artista, trecho da letra e o player oficial (Spotify,
--   YouTube ou Deezer), guardado como fonte + id da faixa, nunca como URL livre.
-- * vokki_em_alta(): posts públicos mais curtidos, comentados e republicados
--   nos últimos 7 dias.
-- Rodar MANUALMENTE no Supabase: SQL Editor → colar tudo → Run.
-- Só ACRESCENTA. Posts antigos continuam visíveis só para amigos.

begin;

alter table public.posts add column if not exists visibilidade text not null default 'amigos';
alter table public.posts add column if not exists musica jsonb;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'posts_visibilidade_valida') then
    alter table public.posts add constraint posts_visibilidade_valida
      check (visibilidade in ('amigos', 'publico'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'posts_musica_valida') then
    alter table public.posts add constraint posts_musica_valida check (
      musica is null or (
        jsonb_typeof(musica) = 'object'
        and length(musica::text) <= 1500
        and length(coalesce(musica->>'titulo', '')) between 1 and 120
        and length(coalesce(musica->>'artista', '')) <= 120
        and length(coalesce(musica->>'trecho', '')) <= 300
        and (
          (musica->>'fonte') is null
          or (musica->>'fonte' = 'spotify' and coalesce(musica->>'faixa', '') ~ '^[A-Za-z0-9]{22}$')
          or (musica->>'fonte' = 'youtube' and coalesce(musica->>'faixa', '') ~ '^[A-Za-z0-9_-]{11}$')
          or (musica->>'fonte' = 'deezer'  and coalesce(musica->>'faixa', '') ~ '^[0-9]{1,15}$')
        )
      )
    );
  end if;
end $$;

create index if not exists posts_publicos_recentes
  on public.posts (created_at desc)
  where visibilidade = 'publico' and parent_post_id is null;

-- Posts públicos com mais interação nos últimos 7 dias (curtidas e fogo valem 1,
-- comentários 2, republicações 3). "Não curti" não conta. Só entra quem tem pontos.
-- Posts de quem você bloqueou, ou de quem bloqueou você, ficam de fora.
-- Roda com as permissões de quem chama (security invoker): respeita o RLS de posts.
create or replace function public.vokki_em_alta(p_limite int default 10)
returns table (post_id uuid, pontos int)
language sql stable security invoker set search_path = public as $$
  select id, pontos from (
    select p.id, p.created_at, (
        (select count(*) from reactions r where r.post_id = p.id and r.type <> 'dislike')
      + 2 * (select count(*) from comments c where c.post_id = p.id)
      + 3 * (select count(*) from posts rp where rp.parent_post_id = p.id)
    )::int as pontos
    from posts p
    where p.visibilidade = 'publico'
      and p.parent_post_id is null
      and p.created_at > now() - interval '7 days'
      and not public.vokki_bloqueio_entre(auth.uid(), p.user_id)
  ) t
  where pontos > 0
  order by pontos desc, created_at desc
  limit least(greatest(coalesce(p_limite, 10), 1), 30);
$$;

revoke all on function public.vokki_em_alta(int) from public, anon;
grant execute on function public.vokki_em_alta(int) to authenticated;

commit;
