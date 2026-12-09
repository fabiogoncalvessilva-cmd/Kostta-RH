# Ligar o app Escala Kostta à nuvem: passo a passo

São três partes. Nenhuma mexe no código: é tudo clicando em sites.

**Por que cada parte existe**
- **Parte A (Supabase):** o Supabase é o banco onde os dados vão ficar. Hoje ele está vazio, sem nenhuma "gaveta". O arquivo `001_nuvem.sql` cria essas gavetas (tabelas) e as regras de quem vê o quê.
- **Parte B (Supabase):** o app pede um código no e-mail para entrar. Aqui você só ajusta o texto desse e-mail.
- **Parte C (GitHub Pages):** como no Kostta-Loja, o próprio GitHub publica as telas do app num endereço de internet, para abrir e instalar no computador e no celular. Os dados continuam no Supabase.

---

## Parte A: criar as tabelas (5 minutos)

1. Entre em **supabase.com** e abra o projeto **Kostta-RH**.
2. No menu da esquerda, clique no ícone **SQL Editor** (parece um terminal `>_`).
3. Clique em **+ New query** (ou "New SQL snippet").
4. Abra o arquivo `001_nuvem.sql` (anexo no chat). Selecione tudo (Ctrl+A), copie (Ctrl+C) e cole na área em branco do Supabase (Ctrl+V).
5. Vá até as **últimas linhas** do que colou. Ache `SEU_EMAIL_AQUI` e troque pelo seu e-mail, mantendo as aspas simples. Exemplo:
   `values (lower('fabio@empresa.com.br'), 'Gerente de RH', 'rh')`
6. Clique em **Run** (canto inferior direito) ou aperte Ctrl+Enter.
7. Deve aparecer **"Success. No rows returned"**. Para conferir, clique em **Table Editor** no menu da esquerda: devem aparecer as tabelas `acessos`, `rede_dados`, `rh_dados`, `loja_dados` e `historico_dados`. Em `acessos`, deve estar o seu e-mail.

Se der erro, tire um print e me mande.

## Parte B: e-mail com o código de entrada (3 minutos)

1. Ainda no Supabase, menu da esquerda: **Authentication**.
2. Clique em **Emails** (em algumas telas aparece como "Email Templates").
3. Abra o modelo **Magic Link**.
4. No campo **Subject** (assunto), escreva: `Código de acesso - Escala Kostta`
5. No campo do corpo da mensagem, apague o que tem e cole:
   `<p>Seu código para entrar na Escala Kostta é: <b>{{ .Token }}</b></p>`
   (o `{{ .Token }}` vira o código de 6 dígitos quando o e-mail é enviado).
6. Clique em **Save**.
7. Faça o mesmo no modelo **Confirm signup** (é o e-mail que vai na primeira vez de cada pessoa): mesmo assunto e mesmo texto com `{{ .Token }}`, e **Save**.

Observação: o Supabase gratuito envia poucos e-mails por hora. Para testar com você e a gerente de RH, basta. Antes de liberar para todas as lojas, configuramos o e-mail da empresa para fazer o envio.

## Parte C: colocar o app no ar pelo GitHub Pages (5 minutos)

1. Abra **github.com/fabiogoncalvessilva-cmd/Kostta-RH** e clique em **Settings** (engrenagem, no alto, à direita das abas).
2. **Deixar público:** em **General**, role até o fim, na área vermelha **Danger Zone**. Clique em **Change visibility > Change to public** e confirme. (O código não tem senha nem dado de ninguém; os dados ficam protegidos pelo login do Supabase.)
3. **Ligar o Pages:** no menu da esquerda, clique em **Pages**. Em **Build and deployment > Source**, escolha **GitHub Actions**.
4. **Publicar:** clique na aba **Actions** (no alto). Na esquerda, clique em **Publicar no GitHub Pages** e depois no botão **Run workflow > Run workflow**.
5. Espere uns 2 minutos, até aparecer o sinal verde ✓. O app fica em:
   **https://fabiogoncalvessilva-cmd.github.io/Kostta-RH/**
6. Volte ao Supabase: **Authentication > URL Configuration**. Em **Site URL**, cole esse endereço e clique em **Save**. Em **Redirect URLs**, clique em **Add URL**, cole o mesmo endereço e salve.

## Depois: primeiro acesso

1. Abra https://fabiogoncalvessilva-cmd.github.io/Kostta-RH/ no Chrome do computador.
2. Digite seu e-mail e clique em **Receber código**. Abra o e-mail, copie o código e digite no app.
3. Como o banco está vazio, o app pede a cópia. Escolha o arquivo `.json` baixado na v18 em **Testes com o time > Baixar cópia** e clique em **Carregar cópia**.
4. Para instalar: no Chrome, clique no ícone de instalar na barra de endereço (um monitor com seta) e confirme. No celular, abra o endereço e use "Adicionar à tela inicial".
5. Cadastre os outros acessos em **Cadastros e ajustes > Perfis**, com o e-mail de cada pessoa.

Daqui para frente, cada vez que eu subir uma melhoria no GitHub, o app se atualiza sozinho.
