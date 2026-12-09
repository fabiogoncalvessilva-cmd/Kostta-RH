-- Kostta RH · Escala de Trabalho: banco da fase 1 (app 0.18)
-- Rode inteiro no Supabase: SQL Editor > New query > colar > Run.
-- Pode rodar de novo sem perder dados (só cria o que falta e recria as regras).
--
-- Desenho: os dados ficam em documentos JSON, como no protótipo, separados por loja.
--   rede_dados  : lojas, turnos, feriados e eventos, domingo de referência (todos os perfis leem)
--   rh_dados    : histórico de alterações e o que não é de uma loja (RH e Diretoria leem)
--   loja_dados  : setores, horários, colaboradores, ocorrências, candidatos, organograma,
--                 ajustes e versões de cada loja (gerente lê só a sua)
--   acessos     : quem entra no app (e-mail), com nível e loja
--   historico_dados : cópia automática de cada versão anterior dos documentos (nada se perde)
-- Só o Gerente de RH (nível rh) grava.

create table if not exists public.acessos (
  email       text primary key check (email = lower(email)),
  nome        text not null default '',
  nivel       text not null check (nivel in ('rh','dir','ger')),
  loja_id     text,
  criado_em   timestamptz not null default now()
);

create table if not exists public.rede_dados (
  id              text primary key default 'rede' check (id = 'rede'),
  dados           jsonb not null,
  atualizado_em   timestamptz not null default now(),
  atualizado_por  text
);

create table if not exists public.rh_dados (
  id              text primary key default 'rh' check (id = 'rh'),
  dados           jsonb not null,
  atualizado_em   timestamptz not null default now(),
  atualizado_por  text
);

create table if not exists public.loja_dados (
  loja_id         text primary key,
  dados           jsonb not null,
  atualizado_em   timestamptz not null default now(),
  atualizado_por  text
);

create table if not exists public.historico_dados (
  id          bigint generated always as identity primary key,
  tabela      text not null,
  chave       text not null,
  dados       jsonb not null,
  versao_de   timestamptz,
  por         text,
  guardado_em timestamptz not null default now(),
  apagado     boolean not null default false
);
create index if not exists historico_dados_chave on public.historico_dados (tabela, chave, guardado_em desc);

-- Quem é o usuário logado
create or replace function public.meu_email() returns text
language sql stable as $$ select lower(coalesce(auth.jwt() ->> 'email', '')) $$;

create or replace function public.meu_nivel() returns text
language sql stable security definer set search_path = public as $$
  select nivel from public.acessos where email = public.meu_email()
$$;

create or replace function public.minha_loja() returns text
language sql stable security definer set search_path = public as $$
  select loja_id from public.acessos where email = public.meu_email()
$$;

-- Carimbo de quem gravou e cópia da versão anterior
create or replace function public.carimbar() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'UPDATE' and new.dados is not distinct from old.dados then
    return old;  -- nada mudou: não grava nem guarda histórico
  end if;
  new.atualizado_em := now();
  new.atualizado_por := public.meu_email();
  if tg_op = 'UPDATE' then
    insert into public.historico_dados (tabela, chave, dados, versao_de, por)
    values (tg_table_name, coalesce(to_jsonb(old) ->> 'loja_id', to_jsonb(old) ->> 'id'), old.dados, old.atualizado_em, old.atualizado_por);
  end if;
  return new;
end $$;

create or replace function public.guardar_apagado() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.historico_dados (tabela, chave, dados, versao_de, por, apagado)
  values (tg_table_name, coalesce(to_jsonb(old) ->> 'loja_id', to_jsonb(old) ->> 'id'), old.dados, old.atualizado_em, public.meu_email(), true);
  return old;
end $$;

drop trigger if exists carimbo on public.rede_dados;
drop trigger if exists carimbo on public.rh_dados;
drop trigger if exists carimbo on public.loja_dados;
drop trigger if exists apagado on public.loja_dados;
create trigger carimbo before insert or update on public.rede_dados for each row execute function public.carimbar();
create trigger carimbo before insert or update on public.rh_dados   for each row execute function public.carimbar();
create trigger carimbo before insert or update on public.loja_dados for each row execute function public.carimbar();
create trigger apagado before delete on public.loja_dados for each row execute function public.guardar_apagado();

-- Regras de acesso (RLS)
alter table public.acessos         enable row level security;
alter table public.rede_dados      enable row level security;
alter table public.rh_dados        enable row level security;
alter table public.loja_dados      enable row level security;
alter table public.historico_dados enable row level security;

drop policy if exists ver_acessos on public.acessos;
drop policy if exists rh_grava_acessos on public.acessos;
create policy ver_acessos on public.acessos for select to authenticated
  using (email = public.meu_email() or public.meu_nivel() = 'rh');
create policy rh_grava_acessos on public.acessos for all to authenticated
  using (public.meu_nivel() = 'rh') with check (public.meu_nivel() = 'rh');

drop policy if exists ler_rede on public.rede_dados;
drop policy if exists rh_grava_rede on public.rede_dados;
create policy ler_rede on public.rede_dados for select to authenticated
  using (public.meu_nivel() is not null);
create policy rh_grava_rede on public.rede_dados for all to authenticated
  using (public.meu_nivel() = 'rh') with check (public.meu_nivel() = 'rh');

drop policy if exists ler_rh on public.rh_dados;
drop policy if exists rh_grava_rh on public.rh_dados;
create policy ler_rh on public.rh_dados for select to authenticated
  using (public.meu_nivel() in ('rh','dir'));
create policy rh_grava_rh on public.rh_dados for all to authenticated
  using (public.meu_nivel() = 'rh') with check (public.meu_nivel() = 'rh');

drop policy if exists ler_loja on public.loja_dados;
drop policy if exists rh_grava_loja on public.loja_dados;
create policy ler_loja on public.loja_dados for select to authenticated
  using (public.meu_nivel() in ('rh','dir') or (public.meu_nivel() = 'ger' and loja_id = public.minha_loja()));
create policy rh_grava_loja on public.loja_dados for all to authenticated
  using (public.meu_nivel() = 'rh') with check (public.meu_nivel() = 'rh');

drop policy if exists rh_le_historico on public.historico_dados;
create policy rh_le_historico on public.historico_dados for select to authenticated
  using (public.meu_nivel() = 'rh');

revoke all on public.acessos, public.rede_dados, public.rh_dados, public.loja_dados, public.historico_dados from anon;
grant select, insert, update, delete on public.acessos, public.rede_dados, public.rh_dados, public.loja_dados to authenticated;
grant select on public.historico_dados to authenticated;

-- PRIMEIRO ACESSO: troque o e-mail abaixo pelo seu (o mesmo que vai usar para entrar) e rode.
-- Depois, os outros acessos são cadastrados no próprio app, em Cadastros e ajustes > Perfis.
insert into public.acessos (email, nome, nivel)
values (lower('SEU_EMAIL_AQUI'), 'Gerente de RH', 'rh')
on conflict (email) do update set nivel = 'rh';
