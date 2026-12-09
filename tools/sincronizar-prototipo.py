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

# 6b. Perfis: senha inicial ao cadastrar (a pessoa troca no primeiro acesso).
troca("<label>Nível${sel('nv',NIV.slice(0,3).map(n=>[n[0],n[1]]),u.nivel)}</label><label>Loja (gerente)${sel('lj',S.lojas.map(l=>[l.id,l.nome]),u.lojas==='all'?S.loja:u.lojas)}</label></div>",
      "<label>Nível${sel('nv',NIV.slice(0,3).map(n=>[n[0],n[1]]),u.nivel)}</label><label>Loja (gerente)${sel('lj',S.lojas.map(l=>[l.id,l.nome]),u.lojas==='all'?S.loja:u.lojas)}</label>"
      "${NV?`<label class=\"full\">${id?'Nova senha (deixe em branco para manter a atual)':'Senha inicial'}<input type=\"text\" id=\"sen\" autocomplete=\"off\" placeholder=\"Mínimo 8 caracteres\"></label><p class=\"full mut\" style=\"font-size:13px;margin:-4px 0 0\">Passe esta senha para a pessoa. No primeiro acesso, o app pede para ela criar a própria senha.</p>`:''}</div>")
troca("onOk=()=>{const nome=val('nome'),nivel=val('nv');if(!nome)return 'Informe o nome.';",
      "onOk=()=>{const nome=val('nome'),nivel=val('nv');if(!nome)return 'Informe o nome.';"
      "if(NV){const em=val('em').toLowerCase(),sen=dlg.querySelector('#sen')?val('sen'):'';if(!/^\\S+@\\S+\\.\\S+$/.test(em))return 'Informe um e-mail válido.';if(!id&&sen.length<8)return 'Informe uma senha inicial com pelo menos 8 caracteres.';if(id&&sen&&sen.length<8)return 'A nova senha precisa ter pelo menos 8 caracteres.';if(sen)nuvem.senhaPendente(em,sen)}")

# 7. Sobre: versão do app (package.json) e de qual protótipo vieram as telas.
import json
ver_app = json.loads(pathlib.Path(__file__).resolve().parent.parent.joinpath('package.json').read_text())['version'].rsplit('.', 1)[0]
m2 = re.search(r"const SOBRE=\{nome:'Protótipo',ver:'(v\d+)',data:'([^']*)',base:'',onde:'[^']*'\};", js)
if not m2:
    sys.exit('Não achei a constante SOBRE do protótipo.')
js = js.replace(m2.group(0), "const SOBRE={nome:'App',ver:'%s',data:'%s',base:'Protótipo %s',onde:'Na nuvem do RH Kostta (Supabase). Cada alteração é salva em segundos, e as versões anteriores ficam guardadas.'};" % (ver_app, m2.group(2), m2.group(1)))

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
