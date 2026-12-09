#!/usr/bin/env python3
"""Gera src/app.js a partir do protótipo (arquivo .html) e liga o banco na nuvem.

Uso: python3 tools/sincronizar-prototipo.py caminho/kostta-rh-vN.html
Cada ajuste abaixo procura um trecho exato do protótipo; se o protótipo mudar
esse trecho, o script para e avisa, em vez de gerar um app quebrado.
"""
import re, sys, pathlib

src = pathlib.Path(sys.argv[1]).read_text(encoding='utf-8')
m = re.search(r'<script>\n(\{\n.*\n\})\n</script>', src, re.S)
if not m:
    sys.exit('Não achei o bloco de script do protótipo.')
js = m.group(1)

def troca(antes, depois, vezes=1):
    global js
    n = js.count(antes)
    if n != vezes:
        sys.exit(f'Trecho encontrado {n} vez(es), esperado {vezes}:\n{antes}')
    js = js.replace(antes, depois)

# 1. Abrir pela nuvem (login, leitura, importação); sem nuvem configurada, segue como antes.
troca("let S;\ntry{S=JSON.parse(localStorage.getItem('kostta-rh-v1')||localStorage.getItem('kostta-escala-v1'))}catch(e){S=null}\nif(!S||!S.lojas)S=seed();",
      "let S;const NV=await nuvem.iniciar(()=>seed());let NV_US=null;\n"
      "if(NV){S=NV.S;try{S.loja=(JSON.parse(localStorage.getItem('kostta-rh-v1'))||{}).loja}catch(e){}}\n"
      "else{try{S=JSON.parse(localStorage.getItem('kostta-rh-v1')||localStorage.getItem('kostta-escala-v1'))}catch(e){S=null}\nif(!S||!S.lojas)S=seed();}")

# 2. Gravar na nuvem junto com a cópia local.
troca("const persist=()=>{try{localStorage.setItem('kostta-rh-v1',JSON.stringify(S))}catch(e){}};",
      "const persist=()=>{try{localStorage.setItem('kostta-rh-v1',JSON.stringify(S))}catch(e){}if(NV){NV_US=S.usuarios;nuvem.salvar(S)}};\n"
      "const nvUsuarios=()=>{if(NV&&NV_US)S.usuarios=NV_US.slice()};\n"
      "if(NV){NV_US=S.usuarios;UI.perfil=NV.perfil;if(NV.acesso.nivel==='ger'&&NV.acesso.loja_id)S.loja=NV.acesso.loja_id;if(!S.lojas.some(l=>l.id===S.loja))S.loja=S.lojas[0]&&S.lojas[0].id;\n"
      "  nuvem.quandoMudarFora(x=>{const l=S.loja;S=x;S.loja=l;norm();NV_US=S.usuarios;try{localStorage.setItem('kostta-rh-v1',JSON.stringify(S))}catch(e){}VER++;render()})}")

# 3. Carregar cópia, zerar e restaurar exemplo não mexem nos acessos de quem entra no app.
troca("norm();novoInicio();", "norm();nvUsuarios();novoInicio();", 3)

# 4. Histórico com o nome de quem alterou.
troca("const log=m=>{S.hist.unshift({t:stamp(),u:'Fábio',m});save()};",
      "const log=m=>{S.hist.unshift({t:stamp(),u:(NV&&(NV.acesso.nome||NV.acesso.email))||'Fábio',m});save()};")

# 5. Gerente de loja: a loja vem do acesso.
troca("const v=S.lojas.filter(l=>l.id==='l3');", "const v=S.lojas.filter(l=>l.id===(NV&&NV.acesso.loja_id||'l3'));")

# 6. Perfil vem do login: troca a caixa de perfil pelo nome e o botão Sair.
troca("$('#selPerfil').addEventListener('change',e=>{UI.perfil=e.target.value;render();toast(PERF[UI.perfil].msg)});",
      "$('#selPerfil').addEventListener('change',e=>{UI.perfil=e.target.value;render();toast(PERF[UI.perfil].msg)});\n"
      "if(NV){const lb=$('#selPerfil').closest('label');lb.outerHTML=`<span class=\"nv-user\">${esc(NV.acesso.nome||NV.acesso.email)} · ${PERF[UI.perfil].nome}${NV.acesso.nivel==='ger'?' ('+esc(loja().nome)+')':''} <button class=\"link\" id=\"nvSair\">Sair</button></span>`;$('#nvSair').addEventListener('click',()=>nuvem.sair())}")

# 6b. Perfis: contas criadas na tela de entrada aguardando liberação.
troca("function dlgUsr(id){\n  const u=S.usuarios.find(x=>x.id===id)||{nome:'',email:'',nivel:'ger',lojas:S.loja};",
      "function dlgUsr(id,pre){\n  const u=S.usuarios.find(x=>x.id===id)||Object.assign({nome:'',email:'',nivel:'ger',lojas:S.loja},pre||{});")
troca('  <h2 style="margin:28px 0 8px">Acessos cadastrados</h2>',
      "  ${NV&&nuvem.pedidos(S.usuarios).length?`<h2 style=\"margin:28px 0 8px\">Pedidos de acesso</h2><p class=\"mut\" style=\"margin:0 0 8px\">Pessoas que criaram conta e aguardam liberação. Clique em Liberar para escolher o nível e as lojas.</p><div class=\"scroll\"><table class=\"stack\"><thead><tr><th>Nome</th><th>E-mail</th><th>Pedido em</th><th></th></tr></thead><tbody>${nuvem.pedidos(S.usuarios).map(p=>`<tr><td data-l=\"Nome\"><b>${esc(p.nome||'')}</b></td><td data-l=\"E-mail\">${esc(p.email)}</td><td data-l=\"Pedido em\">${p.criado_em?new Date(p.criado_em).toLocaleDateString('pt-BR'):''}</td><td class=\"nw\" data-l=\"\"><button class=\"link\" data-act=\"liberar\" data-email=\"${esc(p.email)}\" data-nome=\"${esc(p.nome||'')}\" data-edit>Liberar</button> &nbsp; <button class=\"link\" data-act=\"recusar\" data-email=\"${esc(p.email)}\" data-edit>Recusar</button></td></tr>`).join('')}</tbody></table></div>`:''}\n"
      '  <h2 style="margin:28px 0 8px">Acessos cadastrados</h2>')
troca("  else if(a==='sobre')dlgSobre();",
      "  else if(a==='sobre')dlgSobre();\n  else if(a==='liberar'&&!ro)dlgUsr(null,{nome:b.dataset.nome,email:b.dataset.email,nivel:'ger'});\n  else if(a==='recusar'&&!ro){if(!confirma(b,'Confirmar recusa'))return;nuvem.recusarPedido(b.dataset.email).then(()=>{render();toast('Pedido recusado.')})}")
troca("onOk=()=>{const nome=val('nome'),nivel=val('nv');if(!nome)return 'Informe o nome.';",
      "onOk=()=>{const nome=val('nome'),nivel=val('nv');if(!nome)return 'Informe o nome.';if(NV&&!/^\\S+@\\S+\\.\\S+$/.test(val('em')))return 'Informe um e-mail válido.';")

# 7. Sobre: versão do app (package.json) e de qual protótipo vieram as telas.
import json
ver_app = json.loads(pathlib.Path(__file__).resolve().parent.parent.joinpath('package.json').read_text())['version'].rsplit('.', 1)[0]
m2 = re.search(r"const SOBRE=\{nome:'Protótipo',ver:'(v\d+)',data:'([^']*)',base:'',onde:'[^']*'\};", js)
if not m2:
    sys.exit('Não achei a constante SOBRE do protótipo.')
js = js.replace(m2.group(0), "const SOBRE={nome:'App',ver:'%s',data:'%s',base:'Protótipo %s',onde:'Na nuvem do RH Kostta (Supabase). Cada alteração é salva em segundos, e as versões anteriores ficam guardadas.'};" % (ver_app, m2.group(2), m2.group(1)))

# 7b. Lojas vazias: texto de uso real, sem menção a testes.
troca("Os dados foram zerados. Cadastre a primeira loja, depois os setores e horários e os funcionários, para montar o quadro que quer testar.",
      "Comece pela primeira loja. Depois cadastre os setores e horários e os colaboradores.")
troca('Carregar cópia<input type="file" id="impfile2"', 'Carregar arquivo de dados<input type="file" id="impfile2"', 2)

# 7c. Sem lojas, Perfis continua acessível (liberar pedidos de acesso desde o primeiro dia).
troca("if(!S.lojas.length&&r!=='lojas'){location.hash='lojas';return}", "if(!S.lojas.length&&!['lojas','perfis'].includes(r)){location.hash='lojas';return}")

# 8. Estilos: style.css vem do protótipo; o que é só do app fica em app-extra.css.
raiz = pathlib.Path(__file__).resolve().parent.parent
mc = re.search(r'<style>\n?(.*?)</style>', src, re.S)
if not mc:
    sys.exit('Não achei o bloco de estilos do protótipo.')
raiz.joinpath('src/style.css').write_text(mc.group(1).strip() + '\n', encoding='utf-8')
# 9. Botão Sobre no topo do app.
idx = raiz.joinpath('index.html').read_text(encoding='utf-8')
if 'data-act="sobre"' not in idx:
    sys.exit('Falta o botão Sobre no index.html do app.')

out = "import './style.css';\nimport './app-extra.css';\nimport * as nuvem from './nuvem.js';\n" + js + "\n"
pathlib.Path(__file__).resolve().parent.parent.joinpath('src/app.js').write_text(out, encoding='utf-8')
print('src/app.js gerado.')
