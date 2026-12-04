-- Cenários do feed (Em alta) e da música nos posts. Qualquer falha interrompe.
create or replace function pg_temp.como(u text) returns void language sql as
  $$ select set_config('request.jwt.claim.sub', u, false) $$;
create or replace function pg_temp.espera(ok boolean, msg text) returns void language plpgsql as
  $$ begin if not coalesce(ok, false) then raise exception 'FALHOU: %', msg; end if; end $$;
create or replace function pg_temp.erro(sql text, msg text) returns void language plpgsql as $$
begin
  begin execute sql; exception when others then return; end;
  raise exception 'FALHOU (devia dar erro): %', msg;
end $$;

-- Posts: B publica um público popular, um público sem interação, um só para amigos
-- popular e um público antigo. C interage.
insert into posts (id, user_id, content, visibilidade, created_at) values
  ('30000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000b', 'público popular', 'publico', now() - interval '1 day'),
  ('30000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-00000000000b', 'público parado', 'publico', now()),
  ('30000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-00000000000b', 'só amigos', 'amigos', now()),
  ('30000000-0000-0000-0000-000000000004', '00000000-0000-0000-0000-00000000000b', 'público antigo', 'publico', now() - interval '10 days'),
  ('30000000-0000-0000-0000-000000000005', '00000000-0000-0000-0000-00000000000b', 'público só com não curti', 'publico', now());
insert into reactions (post_id, user_id, type) values
  ('30000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000c', 'like'),
  ('30000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-00000000000c', 'fire'),
  ('30000000-0000-0000-0000-000000000004', '00000000-0000-0000-0000-00000000000c', 'like'),
  ('30000000-0000-0000-0000-000000000005', '00000000-0000-0000-0000-00000000000c', 'dislike');
insert into comments (post_id, user_id, content) values
  ('30000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000c', 'boa');
insert into posts (user_id, content, parent_post_id) values
  ('00000000-0000-0000-0000-00000000000c', '', '30000000-0000-0000-0000-000000000001');

insert into posts (id, user_id, content) values ('30000000-0000-0000-0000-000000000009', '00000000-0000-0000-0000-00000000000b', 'sem escolher');
select pg_temp.espera((select visibilidade = 'amigos' from posts where id = '30000000-0000-0000-0000-000000000009'), 'padrão é só para amigos');

set role authenticated;
select pg_temp.como('00000000-0000-0000-0000-00000000000c');
create temp table alta as select * from vokki_em_alta(10);
select pg_temp.espera((select count(*) = 1 from alta), 'só o público popular e recente entra');
select pg_temp.espera((select pontos = 6 from alta where post_id = '30000000-0000-0000-0000-000000000001'), 'curtida 1 + comentário 2 + repost 3');
select pg_temp.espera(not exists (select 1 from alta where post_id = '30000000-0000-0000-0000-000000000003'), 'post só de amigos fora');
select pg_temp.espera(not exists (select 1 from alta where post_id = '30000000-0000-0000-0000-000000000004'), 'post de 10 dias fora');
select pg_temp.espera(not exists (select 1 from alta where post_id = '30000000-0000-0000-0000-000000000005'), 'não curti não conta');
select pg_temp.espera((select count(*) <= 1 from vokki_em_alta(1)), 'limite respeitado');
reset role;
insert into bloqueios (quem, bloqueado) values ('00000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-00000000000c');
set role authenticated;
select pg_temp.espera((select count(*) = 0 from vokki_em_alta(10)), 'quem bloqueou você não aparece no seu Em alta');
reset role;
delete from bloqueios where quem = '00000000-0000-0000-0000-00000000000b';
set role authenticated;
reset role;
select pg_temp.espera(not has_function_privilege('anon', 'vokki_em_alta(int)', 'execute'), 'anon não chama');

-- Visibilidade e música válidas
select pg_temp.erro($$insert into posts (user_id, content, visibilidade) values ('00000000-0000-0000-0000-00000000000b', 'x', 'todos')$$, 'visibilidade inválida');
insert into posts (user_id, content, musica) values ('00000000-0000-0000-0000-00000000000b', '',
  '{"titulo": "Asa Branca", "artista": "Luiz Gonzaga", "trecho": "Quando olhei a terra ardendo", "fonte": "spotify", "faixa": "4uLU6hMCjMI75M1A2tKUQC"}');
insert into posts (user_id, content, musica) values ('00000000-0000-0000-0000-00000000000b', '',
  '{"titulo": "Só o nome"}');
insert into posts (user_id, content, musica) values ('00000000-0000-0000-0000-00000000000b', '',
  '{"titulo": "Vídeo", "fonte": "youtube", "faixa": "dQw4w9WgXcQ"}');
select pg_temp.erro($$insert into posts (user_id, content, musica) values ('00000000-0000-0000-0000-00000000000b', '', '{"titulo": ""}')$$, 'música sem título');
select pg_temp.erro($$insert into posts (user_id, content, musica) values ('00000000-0000-0000-0000-00000000000b', '', '{"titulo": "x", "fonte": "spotify", "faixa": "javascript:alert(1)"}')$$, 'faixa inválida');
select pg_temp.erro($$insert into posts (user_id, content, musica) values ('00000000-0000-0000-0000-00000000000b', '', '{"titulo": "x", "fonte": "soundcloud", "faixa": "123"}')$$, 'fonte desconhecida');
select pg_temp.erro($$insert into posts (user_id, content, musica) values ('00000000-0000-0000-0000-00000000000b', '', '{"titulo": "x", "fonte": "youtube"}')$$, 'fonte sem faixa');
select pg_temp.erro($$insert into posts (user_id, content, musica) values ('00000000-0000-0000-0000-00000000000b', '', jsonb_build_object('titulo', 'x', 'trecho', repeat('a', 301)))$$, 'trecho longo demais');
select pg_temp.erro($$insert into posts (user_id, content, musica) values ('00000000-0000-0000-0000-00000000000b', '', '["lista"]')$$, 'música que não é objeto');
