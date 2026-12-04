-- Vokki — confirmação de idade guardada no banco.
-- Antes, a marca de "maior/menor de idade" ficava no user_metadata, que o próprio
-- usuário consegue alterar pelo navegador. Agora fica numa tabela que só as funções
-- abaixo escrevem: quem informou ser menor fica bloqueado e não consegue desfazer.
-- Rodar MANUALMENTE no Supabase: SQL Editor → colar tudo → Run.
-- Só ACRESCENTA. Tudo numa transação: se algo falhar, nada muda.

begin;

-- A data de nascimento NÃO é guardada: só o resultado (maior ou não) e quando.
create table if not exists public.vokki_idade (
  user_id       uuid primary key references auth.users(id) on delete cascade,
  maior         boolean not null,
  confirmado_em timestamptz not null default now(),
  origem        text not null default 'declaracao' check (origem in ('declaracao', 'moderacao'))
);
alter table public.vokki_idade enable row level security;

-- Cada pessoa só lê a própria linha. Ninguém escreve direto: só pelas funções.
drop policy if exists "vokki: ler minha idade" on public.vokki_idade;
create policy "vokki: ler minha idade" on public.vokki_idade
  for select to authenticated using (user_id = auth.uid());

-- Confirma a idade a partir da data de nascimento. Uma vez "menor", sempre "menor"
-- (só um administrador pode rever). Devolve true se a pessoa tem 18 anos ou mais.
create or replace function public.vokki_confirmar_idade(p_nascimento date)
returns boolean language plpgsql security definer set search_path = public as $$
declare
  eu uuid := auth.uid();
  anos int;
  ok boolean;
begin
  if eu is null then raise exception 'Entre na sua conta.' using errcode = '42501'; end if;
  if p_nascimento is null or p_nascimento < date '1900-01-01' or p_nascimento > current_date then
    raise exception 'Data de nascimento inválida.' using errcode = '22023';
  end if;
  anos := extract(year from age(current_date, p_nascimento))::int;
  insert into vokki_idade as v (user_id, maior) values (eu, anos >= 18)
  on conflict (user_id) do update
    set maior = v.maior and excluded.maior,
        confirmado_em = case when v.maior and excluded.maior then v.confirmado_em else now() end
  returning maior into ok;
  return ok;
end $$;

-- null = ainda não confirmou; true = maior; false = menor (bloqueado).
create or replace function public.vokki_maior_de_idade()
returns boolean language sql stable security definer set search_path = public as $$
  select maior from vokki_idade where user_id = auth.uid();
$$;

-- Administrador marca uma conta como de menor de idade (por exemplo, após denúncia).
-- A conta fica bloqueada no aviso de idade e todas as sessões são encerradas.
create or replace function public.vokki_admin_marcar_menor(p_user uuid)
returns void language plpgsql security definer set search_path = public, auth as $$
begin
  if not vokki_eh_admin() then raise exception 'Sem permissão.' using errcode = '42501'; end if;
  if p_user = auth.uid() then raise exception 'Você não pode marcar a si mesmo.'; end if;
  insert into vokki_idade (user_id, maior, origem) values (p_user, false, 'moderacao')
  on conflict (user_id) do update set maior = false, origem = 'moderacao', confirmado_em = now();
  delete from auth.sessions where user_id = p_user;
end $$;

-- Só usuários logados podem chamar as funções.
revoke all on function public.vokki_confirmar_idade(date) from public, anon;
grant execute on function public.vokki_confirmar_idade(date) to authenticated;
revoke all on function public.vokki_maior_de_idade() from public, anon;
grant execute on function public.vokki_maior_de_idade() to authenticated;
revoke all on function public.vokki_admin_marcar_menor(uuid) from public, anon;
grant execute on function public.vokki_admin_marcar_menor(uuid) to authenticated;
grant select on public.vokki_idade to authenticated;

commit;
