// Banco na nuvem (Supabase): login, leitura, gravação e importação da cópia.
// O protótipo guarda tudo num objeto S. Aqui S é dividido em documentos:
//   rede_dados (todos leem), rh_dados (RH e Diretoria), loja_dados (uma linha por loja)
// e os acessos (Perfis) vão para a tabela acessos.
import { createClient } from '@supabase/supabase-js';
import { SUPABASE_URL, SUPABASE_CHAVE } from './config.js';

const CACHE = 'kostta-rh-v1';
const NIVEL_PERFIL = { rh: 'editor', dir: 'diretoria', ger: 'gerente' };
const REDE = ['lojas', 'ref', 'fer', 'turnos', 'contatos', 'evSeed'];
const POR_COLAB = ['occ', 'he', 'aj']; // chaves "idColaborador|data"
const FORA = ['usuarios', 'loja'];      // acessos vão para a tabela; loja é a escolha da tela

// Aberto pelo link de "Esqueci minha senha"? (o Supabase limpa o endereço logo depois)
const RECUPERAR = /type=recovery/.test(location.hash);
// Convite de instalação do navegador (Chrome/Edge/Android), guardado para o botão "Instalar"
let convite = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); convite = e; document.dispatchEvent(new Event('nv-convite')) });
const instalado = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
export const ativo = Boolean(SUPABASE_URL && SUPABASE_CHAVE);
const sb = ativo ? createClient(SUPABASE_URL, SUPABASE_CHAVE, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'implicit' }
}) : null;

let acesso = null;            // { email, nome, nivel, loja_id }
const enviado = {};           // última versão gravada de cada documento (JSON)
const versao = {};            // atualizado_em visto de cada documento
let acessosEnviados = '';
let listaPedidos = [];       // contas criadas aguardando liberação (só o Gerente de RH vê)
export const pedidos = (us = []) => listaPedidos.filter(p => !us.some(u => (u.email || '').toLowerCase() === p.email));
export async function recusarPedido(email) { const { error } = await sb.from('pedidos_acesso').delete().eq('email', email); if (!error) listaPedidos = listaPedidos.filter(p => p.email !== email); return !error }
let timer = null, gravando = false, pendente = null, aoRemoto = null;

/* ---------- dividir e juntar ---------- */
export function dividir(S) {
  const lojaDe = {};
  for (const f of S.func || []) lojaDe[f.id] = f.lojaId;
  const rede = {}, rh = {}, lojas = {};
  for (const l of S.lojas || []) lojas[l.id] = {};
  const daLoja = id => (lojas[id] = lojas[id] || {});
  for (const k of Object.keys(S)) {
    if (FORA.includes(k)) continue;
    const v = S[k];
    if (REDE.includes(k)) { rede[k] = v; continue }
    if (POR_COLAB.includes(k) && v && typeof v === 'object') {
      rh[k] = {};
      for (const [ch, x] of Object.entries(v)) {
        const l = lojaDe[ch.split('|')[0]];
        if (l) { const d = daLoja(l); (d[k] = d[k] || {})[ch] = x } else rh[k][ch] = x;
      }
      continue;
    }
    if (Array.isArray(v) && v.some(x => x && x.lojaId)) {
      rh[k] = [];
      for (const x of v) {
        if (x && x.lojaId) { const d = daLoja(x.lojaId); (d[k] = d[k] || []).push(x) } else rh[k].push(x);
      }
      continue;
    }
    rh[k] = v;
  }
  // cada loja leva as listas vazias também, para o gerente de loja abrir sem dados faltando
  for (const k of Object.keys(rh)) {
    const vazio = Array.isArray(rh[k]) ? [] : POR_COLAB.includes(k) ? {} : null;
    if (vazio) for (const id of Object.keys(lojas)) if (!(k in lojas[id])) lojas[id][k] = Array.isArray(vazio) ? [] : {};
  }
  return { rede, rh, lojas };
}

export function juntar(rede, rh, lojas) {
  const S = { ...(rh || {}), ...(rede || {}) };
  for (const d of Object.values(lojas || {})) {
    for (const [k, v] of Object.entries(d || {})) {
      if (Array.isArray(v)) S[k] = (Array.isArray(S[k]) ? S[k] : []).concat(v);
      else if (v && typeof v === 'object') S[k] = { ...(S[k] || {}), ...v };
      else if (!(k in S)) S[k] = v;
    }
  }
  for (const k of POR_COLAB) S[k] = S[k] || {};
  return S;
}

/* ---------- tela de entrada ---------- */
const css = `
.nv-tela{position:fixed;inset:0;z-index:9999;background:#0b0b0b;display:flex;align-items:center;justify-content:center;padding:20px;font-family:'Plus Jakarta Sans',system-ui,sans-serif}
.nv-caixa{background:#fff;border-radius:16px;max-width:420px;width:100%;padding:28px;box-shadow:0 10px 40px rgba(0,0,0,.4)}
.nv-caixa img{width:64px;height:64px;border-radius:50%;display:block;margin-bottom:12px}
.nv-caixa h1{font-size:22px;margin:0 0 4px}.nv-caixa p{color:#555;font-size:15px;margin:0 0 16px;line-height:1.45}
.nv-caixa label{display:block;font-size:14px;font-weight:600;margin:0 0 6px}
.nv-caixa input[type=email],.nv-caixa input[type=text],.nv-caixa input[type=password]{width:100%;box-sizing:border-box;font:inherit;font-size:16px;padding:12px;border:1px solid #ccc;border-radius:10px;margin-bottom:12px}
.nv-caixa button{font:inherit;font-weight:700;font-size:16px;width:100%;padding:12px;border-radius:10px;border:0;background:#f28a1a;color:#111;cursor:pointer;margin-bottom:8px}
.nv-caixa button.nv-sec{background:#fff;border:1px solid #111}
.nv-abas{display:flex;gap:4px;background:#f1f1f1;border-radius:10px;padding:4px;margin:4px 0 18px}.nv-abas button{flex:1;margin:0;background:none;border:0;padding:10px;font-weight:600;color:#555}.nv-abas button.on{background:#fff;color:#111;box-shadow:0 1px 3px rgba(0,0,0,.15)}
.nv-caixa .nv-link{background:none;border:0;color:#111;text-decoration:underline;font-weight:500;font-size:15px;padding:6px}
.nv-caixa .nv-ok{color:#1b7f3b;font-size:14px;margin:0 0 8px}
.nv-caixa .nv-erro{color:#c62828;font-size:14px;min-height:20px;margin:0 0 8px}
.nv-caixa .nv-dica{font-size:14px;color:#333;background:#f6f6f6;border-radius:10px;padding:12px;margin:0 0 10px}
.nv-caixa small{display:block;color:#777;font-size:13px;margin-top:8px}
.nv-status{font-size:13px;opacity:.85}
`;
function tela(html) {
  if (!document.getElementById('nv-css')) {
    const st = document.createElement('style'); st.id = 'nv-css'; st.textContent = css; document.head.appendChild(st);
  }
  let t = document.getElementById('nv-tela');
  if (!t) { t = document.createElement('div'); t.id = 'nv-tela'; t.className = 'nv-tela'; document.body.appendChild(t) }
  t.innerHTML = `<div class="nv-caixa"><img src="${import.meta.env.BASE_URL}icons/icon-192.png" alt="RH Mercado Kostta">${html}</div>`;
  return t;
}
const fecharTela = () => document.getElementById('nv-tela')?.remove();
const q = s => document.querySelector('#nv-tela ' + s);

// Erro vindo do link do e-mail (link vencido ou já usado) e limpeza do endereço.
function erroDoLink() {
  const u = new URL(location.href), h = new URLSearchParams(location.hash.replace(/^#/, ''));
  const tem = u.searchParams.get('error_description') || h.get('error_description') || u.searchParams.get('code');
  if (u.search) history.replaceState(null, '', u.pathname + (h.get('error') ? '' : location.hash));
  if (h.get('error')) history.replaceState(null, '', u.pathname);
  return tem ? 'O link do e-mail venceu ou já foi usado. Entre com a sua senha ou clique de novo em "Esqueci minha senha".' : '';
}
function msgErro(e) {
  const m = (e && e.message) || '';
  if (/rate|limit|too many|seconds/i.test(m)) return 'Muitos e-mails enviados em pouco tempo. Espere alguns minutos e tente de novo.';
  return 'Não foi possível concluir: ' + m;
}

function pedirLogin(aviso = '') {
  return new Promise(resolve => {
    const sub = sb.auth.onAuthStateChange((ev, sess) => { if (sess) { sub.data.subscription.unsubscribe(); resolve(sess) } });
    const emailSalvo = () => localStorage.getItem('kostta-email') || '';
    const valido = e => /^\S+@\S+\.\S+$/.test(e);
    const abas = ativa => `<div class="nv-abas"><button class="${ativa === 'entrar' ? 'on' : ''}" data-aba="entrar">Entrar</button><button class="${ativa === 'criar' ? 'on' : ''}" data-aba="criar">Criar conta</button></div>`;
    const ligarAbas = () => document.querySelectorAll('#nv-tela [data-aba]').forEach(b => b.onclick = () => (b.dataset.aba === 'entrar' ? entrar() : criar()));

    const entrar = (msg = '', ok = '') => {
      tela(`<h1>Kostta RH</h1>${abas('entrar')}
        <label for="nv-email">E-mail</label><input type="email" id="nv-email" autocomplete="username" value="${emailSalvo()}">
        <label for="nv-senha">Senha</label><input type="password" id="nv-senha" autocomplete="current-password">
        <p class="nv-erro">${msg}</p>${ok ? `<p class="nv-ok">${ok}</p>` : ''}<button id="nv-entrar">Entrar</button>
        <button class="nv-link" id="nv-esqueci">Esqueci minha senha</button>`);
      ligarAbas();
      const ir = async () => {
        const email = q('#nv-email').value.trim().toLowerCase(), password = q('#nv-senha').value;
        if (!valido(email)) return entrar('Informe um e-mail válido.');
        if (!password) { q('.nv-erro').textContent = 'Digite a sua senha.'; return }
        q('#nv-entrar').disabled = true; localStorage.setItem('kostta-email', email);
        const { error } = await sb.auth.signInWithPassword({ email, password });
        if (error) entrar(/confirm/i.test(error.message) ? 'Confirme o seu e-mail antes de entrar: clique no link que enviamos.' : 'E-mail ou senha incorretos.');
      };
      q('#nv-entrar').onclick = ir; q('#nv-senha').onkeydown = e => { if (e.key === 'Enter') ir() };
      q('#nv-esqueci').onclick = async () => {
        const email = q('#nv-email').value.trim().toLowerCase();
        if (!valido(email)) { q('.nv-erro').textContent = 'Digite o seu e-mail acima e clique de novo em "Esqueci minha senha".'; return }
        q('#nv-esqueci').disabled = true;
        const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
        localStorage.setItem('kostta-email', email);
        if (error) entrar(msgErro(error));
        else entrar('', `Enviamos para ${email} um link para criar uma nova senha. Abra o e-mail neste computador e clique no link.`);
      };
      (emailSalvo() ? q('#nv-senha') : q('#nv-email')).focus();
    };

    const criar = (msg = '') => {
      tela(`<h1>Kostta RH</h1>${abas('criar')}
        <label for="nv-nome">Nome de usuário</label><input type="text" id="nv-nome" autocomplete="name">
        <label for="nv-email">E-mail</label><input type="email" id="nv-email" autocomplete="email">
        <label for="nv-s1">Crie sua senha (mínimo 8 caracteres)</label><input type="password" id="nv-s1" autocomplete="new-password">
        <label for="nv-s2">Confirme sua senha</label><input type="password" id="nv-s2" autocomplete="new-password">
        <p class="nv-erro">${msg}</p><button id="nv-criar">Criar conta</button>`);
      ligarAbas();
      const ir = async () => {
        const nome = q('#nv-nome').value.trim(), email = q('#nv-email').value.trim().toLowerCase(), a = q('#nv-s1').value, b = q('#nv-s2').value;
        const erro = t => { q('.nv-erro').textContent = t };
        if (!nome) return erro('Informe o seu nome.');
        if (!valido(email)) return erro('Informe um e-mail válido.');
        if (a.length < 8) return erro('A senha precisa ter pelo menos 8 caracteres.');
        if (a !== b) return erro('As duas senhas estão diferentes.');
        q('#nv-criar').disabled = true; erro('');
        const { data, error } = await sb.auth.signUp({ email, password: a, options: { data: { nome }, emailRedirectTo: location.origin + location.pathname } });
        localStorage.setItem('kostta-email', email);
        if (error) return criar(/registered|exists/i.test(error.message) ? 'Este e-mail já tem conta. Use "Entrar" ou "Esqueci minha senha".' : msgErro(error));
        if (data.user && Array.isArray(data.user.identities) && !data.user.identities.length) return entrar('Este e-mail já tem conta. Entre com a sua senha ou use "Esqueci minha senha".');
        if (!data.session) entrar('', `Conta criada. Enviamos um e-mail para ${email}: clique no link para confirmar e depois entre com a sua senha.`);
      };
      q('#nv-criar').onclick = ir; q('#nv-s2').onkeydown = e => { if (e.key === 'Enter') ir() };
      q('#nv-nome').focus();
    };
    entrar(aviso);
  });
}

// Link de "Esqueci minha senha": pede a nova senha
function novaSenha() {
  return new Promise(resolve => {
    const ver = (msg = '') => {
      tela(`<h1>Nova senha</h1><p>Crie a sua nova senha para entrar no Kostta RH.</p>
        <label for="nv-s1">Nova senha (mínimo 8 caracteres)</label><input type="password" id="nv-s1" autocomplete="new-password">
        <label for="nv-s2">Confirme a nova senha</label><input type="password" id="nv-s2" autocomplete="new-password">
        <p class="nv-erro">${msg}</p><button id="nv-salvar">Salvar e entrar</button>`);
      const ok = async () => {
        const a = q('#nv-s1').value, b = q('#nv-s2').value;
        if (a.length < 8) { q('.nv-erro').textContent = 'A senha precisa ter pelo menos 8 caracteres.'; return }
        if (a !== b) { q('.nv-erro').textContent = 'As duas senhas estão diferentes.'; return }
        q('#nv-salvar').disabled = true;
        const { error } = await sb.auth.updateUser({ password: a });
        if (error) { ver(/same|different/i.test(error.message) ? 'Escolha uma senha diferente da anterior.' : 'Não foi possível salvar: ' + error.message); return }
        resolve();
      };
      q('#nv-salvar').onclick = ok; q('#nv-s2').onkeydown = e => { if (e.key === 'Enter') ok() };
      q('#nv-s1').focus();
    };
    ver();
  });
}

// Conta criada, mas o Gerente de RH ainda não liberou
async function aguardando(email, nome) {
  await sb.from('pedidos_acesso').upsert({ email, nome: nome || '' });
  tela(`<h1>Cadastro recebido</h1><p>Olá${nome ? ', ' + nome : ''}! A sua conta foi criada. Agora o Gerente de RH precisa liberar o seu acesso e definir o que você pode ver.</p><p>Assim que for liberado, é só entrar de novo.</p><button class="nv-sec" id="nv-sair">Sair</button>`);
  q('#nv-sair').onclick = async () => { await sb.auth.signOut(); location.reload() };
  return new Promise(() => {});
}

// Primeiro acesso do Gerente de RH: o banco ainda não tem cadastros
function importar(exemplo, nome) {
  return new Promise(resolve => {
    const ver = (msg = '') => {
      tela(`<h1>Configuração inicial</h1><p>Bem-vindo${nome ? ', ' + nome.split(' ')[0] : ''}! O Kostta RH ainda não tem cadastros. Escolha como começar:</p>
        <input type="file" id="nv-arq" accept=".json,application/json" hidden>
        <button id="nv-imp">Carregar arquivo de dados</button>
        <small style="margin:-2px 0 14px">Arquivo do Kostta RH (.json) com lojas, setores, colaboradores e escalas.</small>
        <p class="nv-erro">${msg}</p>
        <button class="nv-sec" id="nv-vazio">Começar com cadastro vazio</button>
        <small>Você cadastra lojas, setores e colaboradores em Cadastros e ajustes. Natal e Ano-Novo já vêm no calendário.</small>`);
      q('#nv-imp').onclick = () => q('#nv-arq').click();
      q('#nv-arq').onchange = async () => {
        const f = q('#nv-arq').files[0]; if (!f) return;
        try {
          const d = JSON.parse(await f.text());
          if (!d || !Array.isArray(d.lojas)) throw new Error('formato');
          resolve(d);
        } catch (e) { ver('Este arquivo não é um arquivo de dados do Kostta RH (.json).') }
      };
      q('#nv-vazio').onclick = () => {
        const ex = exemplo() || {};
        location.hash = 'lojas';
        resolve({ lojas: [], setores: [], horarios: [], org: [], func: [], occ: {}, he: {}, aj: {}, ref: ex.ref || '2026-12-06', hist: [], fer: ex.fer || [], cand: [], contatos: { dir: { nome: 'Diretoria' } } });
      };
    };
    ver();
  });
}

// Primeira tela no navegador: instalar o app
function instalar() {
  return new Promise(resolve => {
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
    const seguir = () => { localStorage.setItem('kostta-navegador', '1'); resolve() };
    const ver = () => {
      const pronto = Boolean(convite);
      tela(`<h1>Kostta RH</h1><p>Instale o Kostta RH neste ${ios || /android/i.test(navigator.userAgent) ? 'celular' : 'computador'}: ele abre em janela própria, com atalho na área de trabalho, como um programa.</p>
        ${pronto ? '<button id="nv-instalar">Instalar o Kostta RH</button>'
          : ios ? '<p class="nv-dica">No iPhone ou iPad, toque em <b>Compartilhar</b> e depois em <b>Adicionar à Tela de Início</b>.</p>'
          : '<p class="nv-dica">No Chrome ou Edge, clique no ícone de instalar no fim da barra de endereço, ou no menu <b>⋮ &gt; Transmitir, salvar e compartilhar &gt; Instalar página como app</b>.<br>Se já instalou, abra o Kostta RH pelo atalho.</p>'}
        <button class="nv-link" id="nv-navegador">Continuar no navegador</button>`);
      if (pronto) q('#nv-instalar').onclick = async () => {
        convite.prompt();
        const r = await convite.userChoice; convite = null;
        if (r.outcome === 'accepted') tela('<h1>Instalado</h1><p>O Kostta RH foi instalado e abriu em uma janela própria. Pode fechar esta aba e usar o app pelo atalho.</p><button class="nv-link" id="nv-navegador">Continuar no navegador</button>');
        else ver();
        q('#nv-navegador').onclick = seguir;
      };
      q('#nv-navegador').onclick = seguir;
    };
    document.addEventListener('nv-convite', ver);
    ver();
  });
}

/* ---------- leitura ---------- */
async function lerTudo() {
  const nivel = acesso.nivel;
  const [r1, r2, r3, r4] = await Promise.all([
    sb.from('rede_dados').select('dados,atualizado_em').maybeSingle(),
    nivel === 'ger' ? Promise.resolve({ data: null }) : sb.from('rh_dados').select('dados,atualizado_em').maybeSingle(),
    sb.from('loja_dados').select('loja_id,dados,atualizado_em'),
    nivel === 'rh' ? sb.from('acessos').select('email,nome,nivel,loja_id').order('nome') : Promise.resolve({ data: [acesso] })
  ]);
  if (nivel === 'rh') { const pd = await sb.from('pedidos_acesso').select('email,nome,criado_em').order('criado_em'); listaPedidos = pd.data || [] }
  for (const r of [r1, r2, r3, r4]) if (r.error) throw r.error;
  if (!r1.data) return null;
  const lojas = {};
  versao.rede = r1.data.atualizado_em; enviado.rede = JSON.stringify(r1.data.dados);
  if (r2.data) { versao.rh = r2.data.atualizado_em; enviado.rh = JSON.stringify(r2.data.dados) }
  for (const l of r3.data || []) { lojas[l.loja_id] = l.dados; versao['loja:' + l.loja_id] = l.atualizado_em; enviado['loja:' + l.loja_id] = JSON.stringify(l.dados) }
  const S = juntar(r1.data.dados, r2.data ? r2.data.dados : {}, lojas);
  S.usuarios = (r4.data || []).map(a => ({ id: a.email, nome: a.nome, email: a.email, nivel: a.nivel, lojas: a.nivel === 'ger' ? (a.loja_id || '') : 'all' }));
  acessosEnviados = JSON.stringify(S.usuarios);
  // gerente de loja só enxerga a própria loja
  if (nivel === 'ger') S.lojas = (S.lojas || []).filter(l => l.id === acesso.loja_id);
  return S;
}

/* ---------- início ---------- */
// Devolve { S, acesso, perfil } ou null quando a nuvem não está configurada.
export async function iniciar(exemplo) {
  if (!ativo) return null;
  let { data: { session } } = await sb.auth.getSession();
  // Sem internet: abre a última cópia deste aparelho, só para consulta.
  const semRede = () => {
    const cache = JSON.parse(localStorage.getItem(CACHE) || 'null');
    const a = JSON.parse(localStorage.getItem('kostta-acesso') || 'null');
    if (!(session && cache && a)) return null;
    acesso = { ...a, nivel: a.nivel === 'rh' ? 'dir' : a.nivel }; // não grava sem conexão
    fecharTela();
    status('Sem conexão: mostrando a última cópia deste aparelho, só para consulta. Abra de novo quando a internet voltar.', 'aviso');
    addEventListener('online', () => status('A conexão voltou. Feche e abra o app para atualizar e voltar a editar.', 'aviso'));
    return { S: cache, acesso, perfil: NIVEL_PERFIL[acesso.nivel], offline: true };
  };
  const falhaRede = e => !navigator.onLine || /fetch|network|Failed/i.test((e && e.message) || '');
  if (!navigator.onLine) { const r = semRede(); if (r) return r }
  const doEmail = /access_token|error_description|type=/.test(location.hash + location.search);
  if (!doEmail && !instalado() && !localStorage.getItem('kostta-navegador')) await instalar();
  const aviso = erroDoLink();
  if (!session) session = await pedirLogin(aviso);
  if (RECUPERAR) { await novaSenha(); history.replaceState(null, '', location.pathname) }
  tela('<h1>Abrindo…</h1><p>Carregando os dados da nuvem.</p>');
  const email = (session.user.email || '').toLowerCase();
  const { data: a, error } = await sb.from('acessos').select('email,nome,nivel,loja_id').eq('email', email).maybeSingle();
  if (error) {
    if (falhaRede(error)) { const r = semRede(); if (r) return r }
    tela(`<h1>Erro ao abrir</h1><p>${error.message}</p><button id="nv-de-novo">Tentar de novo</button>`); q('#nv-de-novo').onclick = () => location.reload(); return new Promise(() => {});
  }
  if (!a) return aguardando(email, (session.user.user_metadata || {}).nome);
  acesso = a; localStorage.setItem('kostta-acesso', JSON.stringify(a));
  let S;
  try { S = await lerTudo() } catch (e) {
    if (falhaRede(e)) { const r = semRede(); if (r) return r }
    tela(`<h1>Erro ao abrir</h1><p>${e.message}</p><button id="nv-de-novo">Tentar de novo</button>`); q('#nv-de-novo').onclick = () => location.reload(); return new Promise(() => {});
  }
  if (!S) {
    if (a.nivel !== 'rh') { tela('<h1>Ainda sem dados</h1><p>O Gerente de RH ainda não carregou os cadastros no app. Tente mais tarde.</p>'); return new Promise(() => {}) }
    S = await importar(exemplo, a.nome);
    tela('<h1>Enviando…</h1><p>Gravando os dados na nuvem. Não feche esta janela.</p>');
    await gravarAgora(S, true);
    S = await lerTudo();
  }
  try { const c = JSON.parse(localStorage.getItem(CACHE) || '{}') || {}; localStorage.setItem(CACHE, JSON.stringify({ ...S, loja: c.loja })) } catch (e) {}
  fecharTela();
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') conferirRemoto() });
  addEventListener('online', () => { if (pendente) agendar(pendente) });
  status('Conectado como ' + (a.nome || a.email));
  return { S, acesso: a, perfil: NIVEL_PERFIL[a.nivel] };
}

export const meuAcesso = () => acesso;
export const sair = async () => { await sb.auth.signOut(); localStorage.removeItem('kostta-acesso'); location.reload() };
export const quandoMudarFora = cb => { aoRemoto = cb };

/* ---------- gravação ---------- */
export function salvar(S) {
  if (!ativo || !acesso || acesso.nivel !== 'rh') return;
  agendar(S);
}
function agendar(S) {
  pendente = S; clearTimeout(timer);
  status('Alterações a salvar…');
  timer = setTimeout(() => { gravarAgora(pendente).catch(() => {}) }, 1200);
}

async function gravarAgora(S, primeira = false) {
  if (gravando) { clearTimeout(timer); timer = setTimeout(() => gravarAgora(pendente || S), 800); return }
  if (!navigator.onLine) { status('Sem conexão: as alterações ficam guardadas e sobem quando a internet voltar', 'aviso'); return }
  gravando = true; pendente = null;
  try {
    const { rede, rh, lojas } = dividir(S);
    await gravarDoc('rede', 'rede_dados', { id: 'rede' }, rede, primeira);
    await gravarDoc('rh', 'rh_dados', { id: 'rh' }, rh, primeira);
    for (const [id, d] of Object.entries(lojas)) await gravarDoc('loja:' + id, 'loja_dados', { loja_id: id }, d, primeira);
    // lojas excluídas no app (o banco guarda uma cópia no histórico)
    for (const k of Object.keys(enviado)) {
      if (!k.startsWith('loja:')) continue;
      const id = k.slice(5);
      if (!lojas[id]) {
        const { error } = await sb.from('loja_dados').delete().eq('loja_id', id);
        if (error) throw error;
        delete enviado[k]; delete versao[k];
      }
    }
    await gravarAcessos(S.usuarios || [], primeira);
    status('Salvo na nuvem às ' + new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }));
  } catch (e) {
    if (e && e.conflito) {
      status('Outra pessoa alterou ' + e.conflito + ' ao mesmo tempo. Os dados foram recarregados: confira e refaça a última alteração.', 'erro');
      await recarregar();
    } else {
      pendente = pendente || S;
      status('Não foi possível salvar na nuvem (' + (e && e.message || 'erro') + '). Tentando de novo…', 'erro');
      clearTimeout(timer); timer = setTimeout(() => { if (pendente) gravarAgora(pendente).catch(() => {}) }, 15000);
    }
  } finally { gravando = false }
}

async function gravarDoc(chave, tabela, id, dados, primeira) {
  const json = JSON.stringify(dados);
  if (!primeira && enviado[chave] === json) return;
  let r;
  if (versao[chave]) {
    const campo = Object.keys(id)[0];
    r = await sb.from(tabela).update({ dados }).eq(campo, id[campo]).eq('atualizado_em', versao[chave]).select('atualizado_em');
    if (r.error) throw r.error;
    if (!r.data.length) { const e = new Error('conflito'); e.conflito = chave === 'rede' ? 'os cadastros da rede' : chave === 'rh' ? 'o histórico' : 'os dados de uma loja'; throw e }
  } else {
    r = await sb.from(tabela).upsert({ ...id, dados }).select('atualizado_em');
    if (r.error) throw r.error;
  }
  versao[chave] = r.data[0].atualizado_em; enviado[chave] = json;
}

async function gravarAcessos(us, primeira) {
  const json = JSON.stringify(us);
  if (json === acessosEnviados) return;
  const antes = primeira ? [] : JSON.parse(acessosEnviados || '[]');
  const valido = u => u.email && /^\S+@\S+\.\S+$/.test(u.email) && !/\.example$/i.test(u.email) && ['rh', 'dir', 'ger'].includes(u.nivel);
  const linhas = us.filter(valido).map(u => ({ email: u.email.toLowerCase(), nome: u.nome || '', nivel: u.nivel, loja_id: u.nivel === 'ger' ? (u.lojas || null) : null }));
  if (linhas.length) { const { error } = await sb.from('acessos').upsert(linhas); if (error) throw error }
  const liberados = listaPedidos.filter(p => linhas.some(l => l.email === p.email));
  for (const p of liberados) await recusarPedido(p.email);
  const ficam = new Set(linhas.map(l => l.email));
  const sairam = antes.filter(u => u.email && !ficam.has(u.email.toLowerCase()) && u.email.toLowerCase() !== acesso.email);
  for (const u of sairam) { const { error } = await sb.from('acessos').delete().eq('email', u.email.toLowerCase()); if (error) throw error }
  acessosEnviados = json;
}

/* ---------- mudanças feitas por outra pessoa ---------- */
async function conferirRemoto() {
  if (!acesso || gravando || pendente || !navigator.onLine) return;
  const [a, b, c] = await Promise.all([
    sb.from('rede_dados').select('atualizado_em').maybeSingle(),
    acesso.nivel === 'ger' ? Promise.resolve({ data: null }) : sb.from('rh_dados').select('atualizado_em').maybeSingle(),
    sb.from('loja_dados').select('loja_id,atualizado_em')
  ]);
  if (a.error || b.error || c.error) return;
  const mudou = (a.data && a.data.atualizado_em !== versao.rede) || (b.data && b.data.atualizado_em !== versao.rh) ||
    (c.data || []).some(l => l.atualizado_em !== versao['loja:' + l.loja_id]) ||
    Object.keys(versao).filter(k => k.startsWith('loja:')).length !== (c.data || []).length;
  if (mudou) { await recarregar(); status('Dados atualizados com as alterações mais recentes.') }
}
async function recarregar() {
  for (const k of Object.keys(versao)) delete versao[k];
  for (const k of Object.keys(enviado)) delete enviado[k];
  const S = await lerTudo();
  if (S && aoRemoto) aoRemoto(S);
}

/* ---------- aviso no rodapé ---------- */
function status(txt, tipo) {
  const el = document.getElementById('nv-status');
  if (!el) { setTimeout(() => status(txt, tipo), 300); return }
  el.textContent = txt;
  el.style.color = tipo === 'erro' ? '#ff6b6b' : tipo === 'aviso' ? '#f2b01a' : '';
}
