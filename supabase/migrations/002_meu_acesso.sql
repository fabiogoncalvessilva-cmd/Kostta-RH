-- Libera o seu acesso como Gerente de RH.
-- Troque SEU_EMAIL_AQUI pelo seu e-mail (mantenha as aspas) e clique em Run.
delete from public.acessos where email = 'seu_email_aqui';
insert into public.acessos (email, nome, nivel)
values (lower('SEU_EMAIL_AQUI'), 'Fábio', 'rh')
on conflict (email) do update set nivel = 'rh';
select email, nivel from public.acessos;
