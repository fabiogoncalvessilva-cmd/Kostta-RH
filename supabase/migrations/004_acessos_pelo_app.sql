-- Kostta RH: cadastro de acessos com senha inicial direto pelo app (Perfis).
-- Rode uma vez no SQL Editor. Pode rodar de novo sem problema.
-- Na última linha, troque MinhaSenha123 pela SUA senha (mínimo 8 caracteres).

create extension if not exists pgcrypto with schema extensions;

-- Usado pelo app quando o Gerente de RH cadastra uma pessoa (ou define uma nova senha para ela).
create or replace function public.criar_acesso(p_email text, p_nome text, p_nivel text, p_loja text, p_senha text)
returns void language plpgsql security definer set search_path = public, extensions as $$
declare
  v_id uuid;
  v_email text := lower(trim(p_email));
begin
  if public.meu_nivel() is distinct from 'rh' then
    raise exception 'Somente o Gerente de RH cadastra acessos.';
  end if;
  if v_email !~ '^\S+@\S+\.\S+$' then raise exception 'E-mail inválido.'; end if;
  if p_nivel not in ('rh','dir','ger') then raise exception 'Nível inválido.'; end if;

  insert into public.acessos (email, nome, nivel, loja_id)
  values (v_email, coalesce(p_nome, ''), p_nivel, case when p_nivel = 'ger' then p_loja end)
  on conflict (email) do update set nome = excluded.nome, nivel = excluded.nivel, loja_id = excluded.loja_id;

  if coalesce(p_senha, '') = '' then return; end if;
  if length(p_senha) < 8 then raise exception 'A senha inicial precisa ter pelo menos 8 caracteres.'; end if;

  select id into v_id from auth.users where email = v_email;
  if v_id is null then
    v_id := gen_random_uuid();
    insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
                            raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
                            confirmation_token, recovery_token, email_change_token_new, email_change)
    values ('00000000-0000-0000-0000-000000000000', v_id, 'authenticated', 'authenticated', v_email,
            crypt(p_senha, gen_salt('bf')), now(),
            '{"provider":"email","providers":["email"]}'::jsonb, '{"senha_definida":false}'::jsonb, now(), now(),
            '', '', '', '');
    insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (v_id::text, v_id, jsonb_build_object('sub', v_id::text, 'email', v_email, 'email_verified', true),
            'email', now(), now(), now());
  else
    update auth.users
       set encrypted_password = crypt(p_senha, gen_salt('bf')),
           email_confirmed_at = coalesce(email_confirmed_at, now()),
           raw_user_meta_data = coalesce(raw_user_meta_data, '{}'::jsonb) || '{"senha_definida":false}'::jsonb,
           updated_at = now()
     where id = v_id;
  end if;
end $$;

revoke all on function public.criar_acesso(text, text, text, text, text) from public, anon;
grant execute on function public.criar_acesso(text, text, text, text, text) to authenticated;

-- A SUA senha (só desta vez). Troque MinhaSenha123 pela senha que você quer.
update auth.users
   set encrypted_password = extensions.crypt('MinhaSenha123', extensions.gen_salt('bf')),
       email_confirmed_at = coalesce(email_confirmed_at, now()),
       raw_user_meta_data = coalesce(raw_user_meta_data, '{}'::jsonb) || '{"senha_definida": true}'::jsonb
 where email = 'fabio.goncalves.silva@gmail.com';
