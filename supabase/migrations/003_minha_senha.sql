-- Cria a sua senha direto no banco, sem precisar do e-mail.
-- 1) Troque SEU_EMAIL_AQUI pelo seu e-mail e SUA_SENHA_AQUI pela senha que quer usar (mínimo 8 caracteres).
-- 2) Clique em Run. O resultado deve mostrar o seu e-mail com "tem_senha" = true.
-- 3) Depois de entrar no app, apague esta consulta do SQL Editor (ela guarda a senha escrita).
update auth.users
   set encrypted_password = extensions.crypt('SUA_SENHA_AQUI', extensions.gen_salt('bf')),
       email_confirmed_at = coalesce(email_confirmed_at, now()),
       raw_user_meta_data = coalesce(raw_user_meta_data, '{}'::jsonb) || '{"senha_definida": true}'::jsonb
 where email = lower('SEU_EMAIL_AQUI');

select email, encrypted_password is not null and encrypted_password <> '' as tem_senha
  from auth.users where email = lower('SEU_EMAIL_AQUI');
