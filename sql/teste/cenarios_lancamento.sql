-- Cenários do lançamento (denúncias, bloqueios, moderação, exclusão de conta).
-- As regras de RLS só valem fora do superusuário, então os testes de política
-- rodam com "set role authenticated". Qualquer falha interrompe o teste.
create or replace function pg_temp.como(u text) returns void language sql as
  $$ select set_config('request.jwt.claim.sub', u, false) $$;
create or replace function pg_temp.espera(ok boolean, msg text) returns void language plpgsql as
  $$ begin if not coalesce(ok, false) then raise exception 'FALHOU: %', msg; end if; end $$;
create or replace function pg_temp.erro(sql text, msg text) returns void language plpgsql as $$
begin
  begin execute sql; exception when others then return; end;
  raise exception 'FALHOU (devia dar erro): %', msg;
end $$;

-- Denúncias -----------------------------------------------------------------
set role authenticated;
select pg_temp.como('00000000-0000-0000-0000-00000000000b');
insert into denuncias (tipo, alvo_id, alvo_usuario, motivo, trecho)
  values ('post', '10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000a', 'spam', 'oi');
select pg_temp.erro($$insert into denuncias (tipo, alvo_id, motivo) values ('post', '10000000-0000-0000-0000-000000000001', 'spam')$$,
  'denúncia repetida para o mesmo conteúdo');
select pg_temp.erro($$insert into denuncias (autor_id, tipo, alvo_id, motivo) values ('00000000-0000-0000-0000-00000000000a', 'post', 'x', 'spam')$$,
  'denunciar em nome de outra pessoa');
select pg_temp.erro($$insert into denuncias (tipo, alvo_id, motivo, status) values ('perfil', 'y', 'spam', 'resolvida')$$,
  'criar denúncia já resolvida');
select pg_temp.erro($$select vokki_admin_denuncias()$$, 'quem não é admin não lê denúncias');
select pg_temp.erro($$select vokki_admin_remover('post', '10000000-0000-0000-0000-000000000001')$$, 'quem não é admin não remove');
select pg_temp.como('00000000-0000-0000-0000-00000000000c');
select pg_temp.espera((select count(*) = 0 from denuncias), 'só vê as próprias denúncias');

-- Bloqueios -----------------------------------------------------------------
select pg_temp.como('00000000-0000-0000-0000-00000000000a');
insert into bloqueios (bloqueado) values ('00000000-0000-0000-0000-00000000000d');
select pg_temp.erro($$insert into bloqueios (quem, bloqueado) values ('00000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-00000000000c')$$,
  'bloquear em nome de outra pessoa');
select pg_temp.como('00000000-0000-0000-0000-00000000000d');
select pg_temp.espera((select count(*) = 0 from bloqueios), 'bloqueado não vê quem o bloqueou');
select pg_temp.erro($$insert into recados (sender_id, receiver_id, content) values ('00000000-0000-0000-0000-00000000000d', '00000000-0000-0000-0000-00000000000a', 'oi')$$,
  'bloqueado não manda recado');
insert into recados (sender_id, receiver_id, content) values ('00000000-0000-0000-0000-00000000000d', '00000000-0000-0000-0000-00000000000b', 'oi');
select pg_temp.erro($$insert into friends (requester_id, addressee_id, status) values ('00000000-0000-0000-0000-00000000000d', '00000000-0000-0000-0000-00000000000a', 'pending')$$,
  'bloqueado não pede amizade');
select pg_temp.erro($$insert into comments (post_id, user_id, content) values ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000d', 'oi')$$,
  'bloqueado não comenta no post de quem bloqueou');
select pg_temp.como('00000000-0000-0000-0000-00000000000a');
select pg_temp.erro($$insert into recados (sender_id, receiver_id, content) values ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000d', 'oi')$$,
  'quem bloqueou também não manda recado');
delete from bloqueios where bloqueado = '00000000-0000-0000-0000-00000000000d';
insert into recados (sender_id, receiver_id, content) values ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000d', 'oi');

-- Administração ---------------------------------------------------------------
reset role;
insert into vokki_admins values ('00000000-0000-0000-0000-00000000000a');
insert into auth.sessions (user_id) values ('00000000-0000-0000-0000-00000000000c');
set role authenticated;
select pg_temp.como('00000000-0000-0000-0000-00000000000a');
select pg_temp.espera((select count(*) = 1 from vokki_admin_denuncias()), 'admin lê denúncias');
select pg_temp.espera((select count(*) = 0 from vokki_admins), 'ninguém lê a lista de admins diretamente');
select vokki_admin_remover('post', '10000000-0000-0000-0000-000000000001');
select pg_temp.espera((select count(*) = 0 from posts), 'post e repostagens removidos');
select vokki_admin_fechar((select id from vokki_admin_denuncias()), 'resolvida');
select pg_temp.espera((select count(*) = 0 from vokki_admin_denuncias()), 'denúncia resolvida sai da fila');
select vokki_admin_suspender('00000000-0000-0000-0000-00000000000c', 7);
reset role;
select pg_temp.espera((select banned_until > now() from auth.users where id = '00000000-0000-0000-0000-00000000000c'), 'conta suspensa');
select pg_temp.espera((select count(*) = 0 from auth.sessions), 'sessões encerradas');
set role authenticated;
select pg_temp.erro($$select vokki_admin_suspender('00000000-0000-0000-0000-00000000000a', 7)$$, 'admin não suspende a si mesmo');

-- Excluir a própria conta -------------------------------------------------------
select pg_temp.como('00000000-0000-0000-0000-00000000000d');
select pg_temp.erro($$select vokki_excluir_minha_conta(true)$$, 'simulação termina com erro proposital');
reset role;
select pg_temp.espera((select count(*) = 1 from profiles where id = '00000000-0000-0000-0000-00000000000d'), 'simulação não apaga nada');
set role authenticated;
select vokki_excluir_minha_conta();
reset role;
select pg_temp.espera((select count(*) = 0 from profiles where id = '00000000-0000-0000-0000-00000000000d'), 'perfil apagado');
select pg_temp.espera((select count(*) = 0 from auth.users where id = '00000000-0000-0000-0000-00000000000d'), 'login apagado');
select pg_temp.espera((select count(*) = 0 from messages where user_id = '00000000-0000-0000-0000-00000000000d'), 'mensagens apagadas');
select pg_temp.espera((select count(*) = 0 from recados where '00000000-0000-0000-0000-00000000000d' in (sender_id, receiver_id)), 'recados apagados');

-- Dona da comunidade sai: a comunidade passa para outra pessoa
set role authenticated;
select pg_temp.como('00000000-0000-0000-0000-00000000000a');
select vokki_excluir_minha_conta();
reset role;
select pg_temp.espera((select creator_id = '00000000-0000-0000-0000-00000000000b' from communities where name = 'Cinema'),
  'comunidade passa para o membro que ficou');
select pg_temp.espera((select count(*) = 0 from vokki_admins), 'admin removido junto');

-- Tempo real e permissões ---------------------------------------------------------
select pg_temp.espera(exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'messages'),
  'messages no tempo real');
select pg_temp.espera(not has_function_privilege('anon', 'vokki_excluir_minha_conta(boolean)', 'execute'), 'anon não exclui conta');
select pg_temp.espera(not has_function_privilege('authenticated', 'vokki_apagar_comunidade(uuid)', 'execute'), 'função interna fechada');
select pg_temp.espera(has_function_privilege('authenticated', 'vokki_admin_remover(text,text)', 'execute'), 'logado chama (e a função confere se é admin)');

select 'TODOS OS CENÁRIOS DO LANÇAMENTO PASSARAM' as resultado;
