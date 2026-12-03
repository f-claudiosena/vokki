-- Cenários de uso das funções da fase 3. Qualquer falha interrompe o teste.
create or replace function pg_temp.como(u text) returns void language sql as
  $$ select set_config('request.jwt.claim.sub', u, false) $$;
create or replace function pg_temp.espera(ok boolean, msg text) returns void language plpgsql as
  $$ begin if not coalesce(ok, false) then raise exception 'FALHOU: %', msg; end if; end $$;
create or replace function pg_temp.erro(sql text, msg text) returns void language plpgsql as $$
begin
  begin execute sql; exception when others then return; end;
  raise exception 'FALHOU (devia dar erro): %', msg;
end $$;

-- Limpeza da fase 2
select pg_temp.espera((select count(*) = 1 from friends where least(requester_id, addressee_id) = '00000000-0000-0000-0000-00000000000a'), 'uma amizade por par');
select pg_temp.espera((select status = 'accepted' from friends limit 1), 'fica a amizade aceita');
select pg_temp.espera((select count(*) = 1 from reactions), 'reação sem duplicata');
select pg_temp.espera((select count(*) = 1 from posts where parent_post_id is not null), 'um repost por pessoa');
select pg_temp.erro($$insert into friends (requester_id, addressee_id, status) values ('00000000-0000-0000-0000-00000000000b','00000000-0000-0000-0000-00000000000a','pending')$$, 'amizade duplicada invertida');

-- Fase 3: membros
select pg_temp.espera((select count(*) = 1 from community_members where user_id = '00000000-0000-0000-0000-00000000000b'), 'membro sem duplicata');
select pg_temp.espera((select count(distinct code) = 2 from topics), 'códigos únicos');

select pg_temp.como('00000000-0000-0000-0000-00000000000c');
select pg_temp.espera(vokki_entrar_comunidade('20000000-0000-0000-0000-000000000001') = 'pending', 'moderada → pendente');
select pg_temp.erro($$select vokki_criar_topico('20000000-0000-0000-0000-000000000001','topico','x','',null,null,false,null)$$, 'pendente não cria tópico');
select pg_temp.erro($$select vokki_moderar_membro('20000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-00000000000b','banir')$$, 'pendente não modera');

select pg_temp.como('00000000-0000-0000-0000-00000000000a');
select vokki_moderar_membro('20000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000c', 'aprovar');
select vokki_moderar_membro('20000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000b', 'promover');
select pg_temp.espera(vokki_papel('20000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000b') = 'moderator', 'promoção');
update communities set perm_topicos = 'moderadores' where id = '20000000-0000-0000-0000-000000000001';

select pg_temp.como('00000000-0000-0000-0000-00000000000c');
select pg_temp.erro($$select vokki_criar_topico('20000000-0000-0000-0000-000000000001','topico','x','',null,null,false,null)$$, 'membro não cria tópico quando só moderadores');
select pg_temp.erro($$select vokki_moderar_membro('20000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-00000000000b','remover')$$, 'membro não remove moderador');
select pg_temp.como('00000000-0000-0000-0000-00000000000a');
select pg_temp.erro($$select vokki_sair_comunidade('20000000-0000-0000-0000-000000000001')$$, 'dono não sai');

-- Moderador cria enquete; membros votam
select pg_temp.como('00000000-0000-0000-0000-00000000000b');
create temp table enq as select vokki_criar_topico('20000000-0000-0000-0000-000000000001', 'enquete', 'Melhor filme?', '<p>vote</p>', null,
  array['Alien', 'Tubarão', ''], false, null) as id;
select pg_temp.espera((select count(*) = 2 from community_poll_options where topic_id = (select id from enq)), 'opções vazias ignoradas');
select pg_temp.erro($$select vokki_criar_topico('20000000-0000-0000-0000-000000000001','enquete','x','',null,array['só uma'],false,null)$$, 'enquete com 1 opção');
select pg_temp.erro($$select vokki_criar_topico('20000000-0000-0000-0000-000000000001','evento','x','',null,null,false,null)$$, 'evento sem data');

-- Dono cria evento (só moderadores podem, e o dono conta como moderador)
select pg_temp.como('00000000-0000-0000-0000-00000000000a');
select vokki_criar_topico('20000000-0000-0000-0000-000000000001', 'evento', 'Sessão', '', now() + interval '2 day', null, false, null);

-- Votação de escolha única: trocar de opção troca o voto; repetir tira o voto
select pg_temp.como('00000000-0000-0000-0000-00000000000c');
select vokki_votar((select id from community_poll_options where option_text = 'Alien'));
select vokki_votar((select id from community_poll_options where option_text = 'Tubarão'));
select pg_temp.espera((select count(*) = 1 from community_poll_votes where user_id = '00000000-0000-0000-0000-00000000000c'), 'voto único trocado');
select vokki_votar((select id from community_poll_options where option_text = 'Tubarão'));
select pg_temp.espera((select count(*) = 0 from community_poll_votes where user_id = '00000000-0000-0000-0000-00000000000c'), 'voto retirado');
select pg_temp.como('00000000-0000-0000-0000-00000000000d');
select pg_temp.erro($$select vokki_votar((select id from community_poll_options where option_text = 'Alien'))$$, 'não membro não vota');

-- Respostas, tranca e moderação de tópico
select pg_temp.como('00000000-0000-0000-0000-00000000000c');
select vokki_responder((select id from enq), '<p>Alien!</p>');
select pg_temp.como('00000000-0000-0000-0000-00000000000b');
select vokki_moderar_topico((select id from enq), 'trancar');
select vokki_moderar_topico((select id from enq), 'fixar');
select pg_temp.como('00000000-0000-0000-0000-00000000000c');
select pg_temp.erro($$select vokki_responder((select id from enq), 'x')$$, 'tópico trancado');
select pg_temp.erro($$select vokki_moderar_topico((select id from enq), 'destrancar')$$, 'membro não destranca');
select pg_temp.erro($$select vokki_apagar_resposta((select id from community_topic_replies limit 1)); select vokki_moderar_topico((select id from enq), 'apagar')$$, 'membro não apaga tópico alheio');
select pg_temp.como('00000000-0000-0000-0000-00000000000b');
select vokki_moderar_topico((select id from enq), 'apagar');
select pg_temp.espera((select count(*) = 0 from community_poll_options where topic_id = (select id from enq)), 'apagar tópico leva as opções');

-- Ban: banido não volta
select vokki_moderar_membro('20000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000c', 'banir');
select pg_temp.como('00000000-0000-0000-0000-00000000000c');
select pg_temp.erro($$select vokki_entrar_comunidade('20000000-0000-0000-0000-000000000001')$$, 'banido não volta');
select pg_temp.como('00000000-0000-0000-0000-00000000000b');
select pg_temp.erro($$select vokki_moderar_membro('20000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-00000000000a','banir')$$, 'moderador não bane o dono');

-- Rodas: código, hashtags e mensagem sem personagem
select pg_temp.como('00000000-0000-0000-0000-00000000000d');
select pg_temp.espera(vokki_entrar_roda(lower((select code from topics where title = 'RP antigo'))) is not null, 'entrar por código (minúsculo)');
select pg_temp.espera((select array_length(joined_topics, 1) = 1 from profiles where name = 'Duda'), 'roda adicionada ao perfil');
select vokki_entrar_roda((select code from topics where title = 'RP antigo'));
select pg_temp.espera((select array_length(joined_topics, 1) = 1 from profiles where name = 'Duda'), 'sem duplicar ao entrar de novo');
select pg_temp.erro($$select vokki_entrar_roda('ZZZZZZ')$$, 'código inexistente');
insert into messages (topic_id, user_id, content) values ((select id from topics limit 1), '00000000-0000-0000-0000-00000000000d', 'oi');
update topics set tags = array['filmes', 'terror'], is_public = true where title = 'RP antigo';
select pg_temp.espera((select count(*) = 1 from topics where tags @> array['terror']), 'busca por hashtag');

-- Permissões das funções
select pg_temp.espera(not has_function_privilege('anon', 'vokki_votar(uuid)', 'execute'), 'anon não executa');
select pg_temp.espera(has_function_privilege('authenticated', 'vokki_votar(uuid)', 'execute'), 'logado executa');

select 'TODOS OS CENÁRIOS PASSARAM' as resultado;
