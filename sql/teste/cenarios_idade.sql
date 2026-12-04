-- Cenários da confirmação de idade. Roda depois dos cenários do lançamento
-- (Ana e Duda já excluíram as contas; sobram Beto e Caio). Qualquer falha interrompe.
create or replace function pg_temp.como(u text) returns void language sql as
  $$ select set_config('request.jwt.claim.sub', u, false) $$;
create or replace function pg_temp.espera(ok boolean, msg text) returns void language plpgsql as
  $$ begin if not coalesce(ok, false) then raise exception 'FALHOU: %', msg; end if; end $$;
create or replace function pg_temp.erro(sql text, msg text) returns void language plpgsql as $$
begin
  begin execute sql; exception when others then return; end;
  raise exception 'FALHOU (devia dar erro): %', msg;
end $$;

insert into auth.users (id) values ('00000000-0000-0000-0000-0000000000e1'), ('00000000-0000-0000-0000-0000000000e2');
insert into vokki_admins values ('00000000-0000-0000-0000-00000000000b');
set role authenticated;

-- Maior de idade
select pg_temp.como('00000000-0000-0000-0000-00000000000c');
select pg_temp.espera(vokki_maior_de_idade() is null, 'sem confirmação → null');
select pg_temp.espera(vokki_confirmar_idade((current_date - interval '30 years')::date), 'adulto → true');
select pg_temp.espera(vokki_maior_de_idade(), 'adulto confirmado');
select pg_temp.espera(vokki_confirmar_idade((current_date - interval '18 years')::date), 'faz 18 hoje → true');
select pg_temp.espera(not vokki_confirmar_idade((current_date - interval '18 years' + interval '1 day')::date), 'faz 18 amanhã → false');

-- Menor: fica bloqueado e não desfaz
select pg_temp.como('00000000-0000-0000-0000-0000000000e1');
select pg_temp.espera(not vokki_confirmar_idade((current_date - interval '15 years')::date), 'menor → false');
select pg_temp.espera(not vokki_confirmar_idade((current_date - interval '40 years')::date), 'menor não vira maior trocando a data');
select pg_temp.espera(vokki_maior_de_idade() = false, 'continua menor');
update vokki_idade set maior = true; -- o RLS ignora: não há regra de escrita
reset role;
select pg_temp.espera((select maior = false from vokki_idade where user_id = '00000000-0000-0000-0000-0000000000e1'), 'update direto não mudou nada');
set role authenticated;
delete from vokki_idade; -- idem
reset role;
select pg_temp.espera((select count(*) = 1 from vokki_idade where user_id = '00000000-0000-0000-0000-0000000000e1'), 'delete direto não apagou');
set role authenticated;
select pg_temp.erro($$insert into vokki_idade (user_id, maior) values ('00000000-0000-0000-0000-0000000000e2', true)$$, 'não insere direto');
select pg_temp.espera((select count(*) = 1 from vokki_idade), 'só lê a própria linha');

-- Datas inválidas
select pg_temp.erro($$select vokki_confirmar_idade(current_date + 1)$$, 'data no futuro');
select pg_temp.erro($$select vokki_confirmar_idade('1800-01-01')$$, 'data antiga demais');
select pg_temp.erro($$select vokki_confirmar_idade(null)$$, 'data vazia');

-- Moderação
select pg_temp.como('00000000-0000-0000-0000-00000000000c');
select pg_temp.erro($$select vokki_admin_marcar_menor('00000000-0000-0000-0000-0000000000e2')$$, 'quem não é admin não marca');
select pg_temp.como('00000000-0000-0000-0000-00000000000b');
select pg_temp.erro($$select vokki_admin_marcar_menor('00000000-0000-0000-0000-00000000000b')$$, 'admin não marca a si mesmo');
select vokki_admin_marcar_menor('00000000-0000-0000-0000-00000000000c');
select pg_temp.como('00000000-0000-0000-0000-00000000000c');
select pg_temp.espera(vokki_maior_de_idade() = false, 'marcado pela moderação fica menor');
select pg_temp.espera(not vokki_confirmar_idade((current_date - interval '30 years')::date), 'não desfaz marcação da moderação');
reset role;

-- Permissões
select pg_temp.espera(not has_function_privilege('anon', 'vokki_confirmar_idade(date)', 'execute'), 'anon não confirma');
select pg_temp.espera(not has_function_privilege('anon', 'vokki_admin_marcar_menor(uuid)', 'execute'), 'anon não marca');

-- Conta apagada leva a linha junto
delete from auth.users where id = '00000000-0000-0000-0000-0000000000e1';
select pg_temp.espera((select count(*) = 0 from vokki_idade where user_id = '00000000-0000-0000-0000-0000000000e1'), 'cascade');
