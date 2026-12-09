# Ligar o app Kostta RH à nuvem: passo a passo

São três partes. Nenhuma mexe no código: é tudo clicando em sites.

**Por que cada parte existe**
- **Parte A (Supabase):** o Supabase é o banco onde os dados vão ficar. Hoje ele está vazio, sem nenhuma "gaveta". O arquivo `001_nuvem.sql` cria essas gavetas (tabelas) e as regras de quem vê o quê.
- **Parte B (entrada):** cada pessoa cria a própria conta no app; o Gerente de RH libera o acesso.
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

## Parte B: contas de acesso (tudo pelo app)

1. Uma única vez: no SQL Editor, rode `005_cadastro_pelo_app.sql`. Não tem nada para trocar no arquivo.
2. **Criar conta:** na tela de entrada, a pessoa clica em **Criar conta** e preenche nome, e-mail, senha e confirmação da senha. Ela recebe um e-mail para confirmar que o endereço é dela.
3. **Liberar:** o pedido aparece para o Gerente de RH em **Cadastros e ajustes > Perfis > Pedidos de acesso**. Clique em **Liberar**, escolha o nível (e a loja, se for Gerente de loja) e salve. Ou **Recusar**.
4. **Esqueci minha senha:** na tela de entrada, a pessoa digita o e-mail e clica em **Esqueci minha senha**. Chega um link; ao clicar, o app pede a nova senha.
5. Ninguém digita senha no SQL nem recebe senha de outra pessoa.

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
2. Se ainda não tem senha, digite o seu e-mail e clique em **Esqueci minha senha**; pelo link do e-mail, crie a senha. Depois, entre com e-mail e senha.
3. Como o banco está vazio, o app pede a cópia. Escolha o arquivo `.json` baixado na v18 em **Testes com o time > Baixar cópia** e clique em **Carregar cópia**.
4. Para instalar: no Chrome, clique no ícone de instalar na barra de endereço (um monitor com seta) e confirme. No celular, abra o endereço e use "Adicionar à tela inicial".
5. Peça para cada pessoa do time clicar em **Criar conta** e libere os pedidos em **Cadastros e ajustes > Perfis**.

Daqui para frente, cada vez que eu subir uma melhoria no GitHub, o app se atualiza sozinho.
