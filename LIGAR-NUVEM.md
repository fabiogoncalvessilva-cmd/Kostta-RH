# Como ligar o app à nuvem (Supabase) e publicar

Faça uma vez, nesta ordem. Leva uns 20 minutos.

## 1. Criar as tabelas no Supabase
1. Abra o projeto **Kostta-RH** no Supabase e vá em **SQL Editor > New query**.
2. Cole todo o conteúdo do arquivo `supabase/migrations/001_nuvem.sql`.
3. Na última parte do arquivo, troque `SEU_EMAIL_AQUI` pelo e-mail com que você vai entrar no app.
4. Clique em **Run**. Deve aparecer "Success". Pode rodar de novo sem perder dados.

## 2. Entrar por código no e-mail
1. Em **Authentication > Emails > Magic Link**, troque o texto do e-mail por algo como:
   `Seu código para entrar na Escala Kostta: {{ .Token }}`
   (o `{{ .Token }}` é o código de 6 dígitos que a pessoa digita no app).
2. Em **Authentication > URL Configuration**, ponha em **Site URL** o endereço do app publicado (passo 3).
3. O envio de e-mails padrão do Supabase é limitado a poucos e-mails por hora. Para o time todo, configure um SMTP próprio em **Authentication > Emails > SMTP Settings** (por exemplo, o e-mail da empresa).

## 3. Publicar (para instalar no computador e no celular)
1. Crie uma conta gratuita na Vercel (vercel.com) entrando com o GitHub.
2. **Add New > Project**, escolha o repositório **Kostta-RH** e clique em **Deploy** (a Vercel reconhece o Vite sozinha).
3. Copie o endereço gerado (algo como `kostta-rh.vercel.app`) e ponha no Site URL do passo 2.

## 4. Primeiro acesso e dados
1. Abra o endereço, digite seu e-mail, receba o código e entre.
2. Como o banco está vazio, o app pede a cópia: escolha o arquivo baixado em **Testes com o time > Baixar cópia** no protótipo (v18) e clique em **Carregar cópia**.
3. Cadastre os outros acessos em **Cadastros e ajustes > Perfis**, com o e-mail de cada pessoa. Quem não estiver lá não entra.

## Como funciona
- **Gerente de RH** altera tudo. **Diretoria** consulta todas as lojas. **Gerente de loja** consulta só a sua loja. Isso é garantido pelo banco, não só pela tela.
- No celular o app é só para consulta.
- Cada alteração vai para a nuvem em segundos (aviso no rodapé). Toda versão anterior dos dados fica guardada no banco, na tabela `historico_dados`.
- Se duas pessoas alterarem a mesma loja ao mesmo tempo, a segunda recebe um aviso e os dados são recarregados para ela refazer a alteração.
- Sem internet, o app abre a última cópia do aparelho, só para consulta.
