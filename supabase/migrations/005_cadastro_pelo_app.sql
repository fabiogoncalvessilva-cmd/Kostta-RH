-- Kostta RH: cadastro pelo próprio app (Criar conta / Esqueci minha senha).
-- Rode uma vez no SQL Editor. Pode rodar de novo sem problema. Não tem nada para trocar.
--
-- Como funciona:
--   1. A pessoa abre o app, clica em "Criar conta", informa nome, e-mail e senha.
--   2. Ela confirma o e-mail pelo link que chega na caixa de entrada.
--   3. O pedido aparece para o Gerente de RH em Cadastros e ajustes > Perfis > Pedidos de acesso.
--   4. O Gerente de RH clica em Liberar, escolhe o perfil (e a loja) e pronto.

create table if not exists public.pedidos_acesso (
  email     text primary key,
  nome      text not null default '',
  criado_em timestamptz not null default now()
);

alter table public.pedidos_acesso enable row level security;

drop policy if exists pedido_proprio_grava on public.pedidos_acesso;
drop policy if exists pedido_proprio_altera on public.pedidos_acesso;
drop policy if exists pedido_ver on public.pedidos_acesso;
drop policy if exists pedido_rh_apaga on public.pedidos_acesso;

-- Cada pessoa só registra o pedido do próprio e-mail
create policy pedido_proprio_grava on public.pedidos_acesso for insert to authenticated
  with check (email = public.meu_email());
create policy pedido_proprio_altera on public.pedidos_acesso for update to authenticated
  using (email = public.meu_email()) with check (email = public.meu_email());
-- A pessoa vê o próprio pedido; o Gerente de RH vê todos
create policy pedido_ver on public.pedidos_acesso for select to authenticated
  using (email = public.meu_email() or public.meu_nivel() = 'rh');
-- Só o Gerente de RH libera (apaga o pedido) ou recusa
create policy pedido_rh_apaga on public.pedidos_acesso for delete to authenticated
  using (public.meu_nivel() = 'rh');

grant select, insert, update, delete on public.pedidos_acesso to authenticated;

-- A senha agora é criada pela própria pessoa no app: a função de senha inicial não é mais usada.
drop function if exists public.criar_acesso(text, text, text, text, text);
