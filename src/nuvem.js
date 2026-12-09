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

export const ativo = Boolean(SUPABASE_URL && SUPABASE_CHAVE);
const sb = ativo ? createClient(SUPABASE_URL, SUPABASE_CHAVE, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'implicit' }
}) : null;

let acesso = null;            // { email, nome, nivel, loja_id }
const enviado = {};           // última versão gravada de cada documento (JSON)
const versao = {};            // atualizado_em visto de cada documento
let acessosEnviados = '';
const senhas = {};          // senha inicial digitada em Perfis, até ser gravada
export function senhaPendente(email, senha) { if (email && senha) senhas[email.toLowerCase()] = senha }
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
.nv-caixa .nv-erro{color:#c62828;font-size:14px;min-height:20px;margin:0 0 8px}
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
  return tem ? 'O link do e-mail venceu ou já foi usado. Peça um código novo abaixo.' : '';
}
function msgErro(e) {
  const m = (e && e.message) || '';
  if (/rate|limit|too many|seconds/i.test(m)) return 'Muitos pedidos em pouco tempo. Espere alguns minutos e use o último e-mail que chegou.';
  return 'Não foi possível enviar o código: ' + m;
}

function pedirLogin(aviso = '') {
  return new Promise(resolve => {
    const sub = sb.auth.onAuthStateChange((ev, sess) => { if (sess) { sub.data.subscription.unsubscribe(); resolve(sess) } });
    const emailSalvo = () => localStorage.getItem('kostta-email') || '';
    // Entrada normal: e-mail e senha
    const entrar = (msg = '') => {
      tela(`<h1>Kostta RH</h1><p>Entre com o seu e-mail e a sua senha.</p>
        <label for="nv-email">E-mail</label><input type="email" id="nv-email" autocomplete="username" value="${emailSalvo()}">
        <label for="nv-senha">Senha</label><input type="password" id="nv-senha" autocomplete="current-password">
        <p class="nv-erro">${msg}</p><button id="nv-entrar">Entrar</button>
        <button class="nv-sec" id="nv-primeiro">Primeiro acesso ou esqueci a senha</button>`);
      const ir = async () => {
        const email = q('#nv-email').value.trim().toLowerCase(), password = q('#nv-senha').value;
        if (!/^\S+@\S+\.\S+$/.test(email)) { q('.nv-erro').textContent = 'Informe um e-mail válido.'; return }
        if (!password) { q('.nv-erro').textContent = 'Digite a sua senha.'; return }
        q('#nv-entrar').disabled = true; q('.nv-erro').textContent = 'Entrando…';
        const { error } = await sb.auth.signInWithPassword({ email, password });
        localStorage.setItem('kostta-email', email);
        if (error) entrar(/confirm/i.test(error.message) ? 'Este e-mail ainda não foi confirmado. Use "Primeiro acesso ou esqueci a senha".' : 'E-mail ou senha incorretos. Se é o seu primeiro acesso, use o botão abaixo.');
      };
      q('#nv-entrar').onclick = ir; q('#nv-senha').onkeydown = e => { if (e.key === 'Enter') ir() };
      q('#nv-primeiro').onclick = () => link();
      (emailSalvo() ? q('#nv-senha') : q('#nv-email')).focus();
    };
    // Primeiro acesso ou senha esquecida: link por e-mail e depois cria a senha
    const link = (msg = '') => {
      tela(`<h1>Primeiro acesso</h1><p>Você recebe um e-mail com um link. Ao clicar, o app abre e pede para você criar a sua senha. Isso só é preciso uma vez.</p>
        <label for="nv-email">E-mail</label><input type="email" id="nv-email" autocomplete="email" value="${emailSalvo()}">
        <p class="nv-erro">${msg}</p><button id="nv-enviar">Receber link de acesso</button><button class="nv-sec" id="nv-volta">Voltar</button>`);
      const ir = async () => {
        const email = q('#nv-email').value.trim().toLowerCase();
        if (!/^\S+@\S+\.\S+$/.test(email)) { q('.nv-erro').textContent = 'Informe um e-mail válido.'; return }
        q('#nv-enviar').disabled = true; q('.nv-erro').textContent = 'Enviando…';
        const { error } = await sb.auth.signInWithOtp({ email, options: { shouldCreateUser: true, emailRedirectTo: location.origin + location.pathname } });
        if (error) { link(msgErro(error)); return }
        localStorage.setItem('kostta-email', email); localStorage.setItem('kostta-pediu-link', email);
        tela(`<h1>Confira seu e-mail</h1><p>Enviamos um link para <b>${email}</b>. Abra o e-mail <b>neste computador</b> e clique no link: o app abre e pede a sua nova senha.</p><button class="nv-sec" id="nv-volta">Voltar</button>`);
        q('#nv-volta').onclick = () => entrar();
      };
      q('#nv-enviar').onclick = ir; q('#nv-email').onkeydown = e => { if (e.key === 'Enter') ir() };
      q('#nv-volta').onclick = () => entrar();
    };
    entrar(aviso);
  });
}

// Depois de entrar pelo link, pede uma senha (uma vez só)
function criarSenha() {
  return new Promise(resolve => {
    const ver = (msg = '') => {
      tela(`<h1>Crie a sua senha</h1><p>Daqui para frente você entra com o seu e-mail e esta senha.</p>
        <label for="nv-s1">Nova senha (mínimo 8 caracteres)</label><input type="password" id="nv-s1" autocomplete="new-password">
        <label for="nv-s2">Repita a senha</label><input type="password" id="nv-s2" autocomplete="new-password">
        <p class="nv-erro">${msg}</p><button id="nv-salvar">Salvar senha e entrar</button>`);
      const ok = async () => {
        const a = q('#nv-s1').value, b = q('#nv-s2').value;
        if (a.length < 8) { q('.nv-erro').textContent = 'A senha precisa ter pelo menos 8 caracteres.'; return }
        if (a !== b) { q('.nv-erro').textContent = 'As duas senhas estão diferentes.'; return }
        q('#nv-salvar').disabled = true;
        const { error } = await sb.auth.updateUser({ password: a, data: { senha_definida: true } });
        if (error) { ver(/same|different/i.test(error.message) ? 'Escolha uma senha diferente da anterior.' : 'Não foi possível salvar: ' + error.message); return }
        resolve();
      };
      q('#nv-salvar').onclick = ok; q('#nv-s2').onkeydown = e => { if (e.key === 'Enter') ok() };
      q('#nv-s1').focus();
    };
    ver();
  });
}

function semAcesso(email) {
  tela(`<h1>Sem acesso</h1><p>O e-mail <b>${email}</b> ainda não tem acesso ao app. Peça ao Gerente de RH para cadastrar você em Cadastros e ajustes &gt; Perfis.</p><button class="nv-sec" id="nv-sair">Entrar com outro e-mail</button>`);
  q('#nv-sair').onclick = async () => { await sb.auth.signOut(); location.reload() };
  return new Promise(() => {});
}

function importar(exemplo) {
  return new Promise(resolve => {
    const ver = (msg = '') => {
      tela(`<h1>Banco vazio</h1><p>É o primeiro acesso. Carregue a cópia (.json) baixada no protótipo, em <b>Testes com o time &gt; Baixar cópia</b>. Todos os cadastros e escalas vão para a nuvem.</p>
        <label for="nv-arq">Arquivo da cópia</label><input type="file" id="nv-arq" accept=".json,application/json" style="margin-bottom:12px">
        <p class="nv-erro">${msg}</p><button id="nv-imp">Carregar cópia</button><button class="nv-sec" id="nv-ex">Começar com os dados de exemplo</button>
        <small>Os dados de exemplo são as Lojas 01, 03 e 07 do protótipo. Dá para zerar depois.</small>`);
      q('#nv-imp').onclick = async () => {
        const f = q('#nv-arq').files[0];
        if (!f) { ver('Escolha o arquivo da cópia.'); return }
        try {
          const d = JSON.parse(await f.text());
          if (!d || !Array.isArray(d.lojas)) throw new Error('formato');
          resolve(d);
        } catch (e) { ver('Este arquivo não é uma cópia da escala. Use o arquivo baixado em Baixar cópia.') }
      };
      q('#nv-ex').onclick = () => resolve(exemplo());
    };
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
  const aviso = erroDoLink();
  if (!session) session = await pedirLogin(aviso);
  // Primeiro acesso ou senha esquecida: quem entrou pelo link cria a senha
  const pediuLink = localStorage.getItem('kostta-pediu-link') === (session.user.email || '').toLowerCase();
  if (!(session.user.user_metadata || {}).senha_definida || pediuLink) { await criarSenha(); localStorage.removeItem('kostta-pediu-link') }
  tela('<h1>Abrindo…</h1><p>Carregando os dados da nuvem.</p>');
  const email = (session.user.email || '').toLowerCase();
  const { data: a, error } = await sb.from('acessos').select('email,nome,nivel,loja_id').eq('email', email).maybeSingle();
  if (error) {
    if (falhaRede(error)) { const r = semRede(); if (r) return r }
    tela(`<h1>Erro ao abrir</h1><p>${error.message}</p><button id="nv-de-novo">Tentar de novo</button>`); q('#nv-de-novo').onclick = () => location.reload(); return new Promise(() => {});
  }
  if (!a) return semAcesso(email);
  acesso = a; localStorage.setItem('kostta-acesso', JSON.stringify(a));
  let S;
  try { S = await lerTudo() } catch (e) {
    if (falhaRede(e)) { const r = semRede(); if (r) return r }
    tela(`<h1>Erro ao abrir</h1><p>${e.message}</p><button id="nv-de-novo">Tentar de novo</button>`); q('#nv-de-novo').onclick = () => location.reload(); return new Promise(() => {});
  }
  if (!S) {
    if (a.nivel !== 'rh') { tela('<h1>Ainda sem dados</h1><p>O Gerente de RH ainda não carregou os cadastros no app. Tente mais tarde.</p>'); return new Promise(() => {}) }
    S = await importar(exemplo);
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
  if (json === acessosEnviados && !Object.keys(senhas).length) return;
  const antes = primeira ? [] : JSON.parse(acessosEnviados || '[]');
  const valido = u => u.email && /^\S+@\S+\.\S+$/.test(u.email) && !/\.example$/i.test(u.email) && ['rh', 'dir', 'ger'].includes(u.nivel);
  const linhas = us.filter(valido).map(u => ({ email: u.email.toLowerCase(), nome: u.nome || '', nivel: u.nivel, loja_id: u.nivel === 'ger' ? (u.lojas || null) : null }));
  for (const l of linhas.filter(l => senhas[l.email])) {
    const { error } = await sb.rpc('criar_acesso', { p_email: l.email, p_nome: l.nome, p_nivel: l.nivel, p_loja: l.loja_id, p_senha: senhas[l.email] });
    if (error) throw error;
    delete senhas[l.email];
  }
  const resto = linhas.filter(l => !senhas[l.email]);
  if (resto.length) { const { error } = await sb.from('acessos').upsert(resto); if (error) throw error }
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
