import './style.css';
import './app-extra.css';
import * as nuvem from './nuvem.js';
{
const DOW=['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'];
const DOWL=['Domingo','Segunda','Terça','Quarta','Quinta','Sexta','Sábado'];
const MES=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
const TURNO={A:'Abertura',I:'Intermediário',F:'Fechamento'};
const ROD={FA:'Feminino A',FB:'Feminino B',MA:'Masculino A',MB:'Masculino B',MC:'Masculino C',ND:'Não trabalha domingo'};
const PAPEL={A:'Abertura',I:'Intermediário',F:'Fechamento'};
const LBL={A:'Abertura',I:'Intermediário',F:'Fechamento',FS:'Folga semanal',FC:'Folga compensatória',FD:'Folga de domingo',FA:'Falta',AT:'Atestado',FE:'Férias',FER:'Feriado com loja fechada (folga)',DES:'Fim da experiência (não renovado)'};
const NA={A:'na abertura',I:'no intermediário',F:'no fechamento'};const NA0={...NA};
const WORK=new Set(['A','I','F']);
const pad=n=>String(n).padStart(2,'0');
const key=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const parse=s=>{const p=s.split('-').map(Number);return new Date(p[0],p[1]-1,p[2])};
const addD=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n);
const br=s=>{const d=typeof s==='string'?parse(s):s;return pad(d.getDate())+'/'+pad(d.getMonth()+1)+'/'+d.getFullYear()};
const brs=d=>pad(d.getDate())+'/'+pad(d.getMonth()+1);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmtH=h=>{if(!h)return '';const p=h.split('-');return p.length===4?`${p[0]} às ${p[1]} / ${p[2]} às ${p[3]}`:p.join(' às ')};
const span=h=>{if(!h)return '';const p=h.split('-');return p[0]+'–'+p[p.length-1]};
const HRE=/^\d{2}:\d{2}(-\d{2}:\d{2}){1,3}$/;
const now=new Date();const TODAY=new Date(now.getFullYear(),now.getMonth(),now.getDate());const TK=key(TODAY);
const uid=()=>Math.random().toString(36).slice(2,9);
const stamp=()=>{const d=new Date();return br(d)+' '+pad(d.getHours())+':'+pad(d.getMinutes())};

/* ---------- dados de exemplo ---------- */
function seedExp(S){
  const set=(id,adm,d30,d90)=>{const f=S.func.find(x=>x.id===id);if(f){f.adm=adm;f.exp={d30,d90}}};
  set('l3f4','2026-11-20','pendente','pendente');set('l3f13','2026-09-20','renovado','pendente');set('l3f9','2026-10-10','renovado','pendente');
}
function seedCand(){
  const c=(nome,setorId,turno,etapa,origem,dom,ent,criado)=>({id:uid(),nome,tel:'',lojaId:'l3',setorId,turno,etapa,origem,dom,obs:'',criado,ent});
  return [
    c('PAULO HENRIQUE LIMA','l3s1','A','Entrevista gestor','Indicação',true,[{data:'2026-11-28',tipo:'Entrevista RH',quem:'Fábio',nota:4,parecer:'Dois anos em açougue de supermercado. Disponível para abertura e domingos.',res:'Segue para o gestor'}],'2026-11-25'),
    c('JOANA PEREIRA','l3s2','F','Aprovado','Site de vagas',true,[{data:'2026-11-24',tipo:'Entrevista RH',quem:'Fábio',nota:4,parecer:'Experiência como operadora de caixa. Mora perto da loja.',res:'Segue para o gestor'},{data:'2026-11-27',tipo:'Entrevista gestor',quem:'Gerência Loja 03',nota:5,parecer:'Boa postura com cliente, aceita fechamento.',res:'Aprovada'}],'2026-11-20'),
    c('BEATRIZ ALVES','l3s0','I','Entrevista RH','Currículo na loja',false,[{data:'2026-12-08',tipo:'Entrevista RH',quem:'Fábio',nota:0,parecer:'',res:'Agendada'}],'2026-12-02'),
    c('LUCAS MOREIRA','l3s3','A','Triagem','Site de vagas',true,[],'2026-12-03'),
    c('CARLOS EDUARDO NUNES','l3s2','A','Reprovado','Indicação',false,[{data:'2026-11-18',tipo:'Entrevista RH',quem:'Fábio',nota:2,parecer:'Sem disponibilidade aos domingos.',res:'Reprovado'}],'2026-11-14')];
}
function seed(){
  const P={A:{sem:'07:00-11:30-13:00-16:54',dom:'07:00-11:00-12:30-17:54'},I:{sem:'09:00-13:00-14:30-18:54',dom:'08:15-12:30-14:00-18:09'},F:{sem:'11:15-14:30-16:00-21:09',dom:'08:15-14:00-15:30-18:09'}};
  const C={A:{sem:'07:50-12:00-13:30-17:44',dom:'07:50-12:00-13:30-17:44'},I:{sem:'09:00-13:00-14:30-18:54',dom:'09:00-13:00-14:30-18:54'},F:{sem:'11:15-14:30-16:00-21:09',dom:'11:15-14:30-16:00-21:09'}};
  const R={A:{sem:'07:50-12:00-13:30-17:44',dom:'07:50-12:00-13:30-17:44'},I:{sem:'',dom:''},F:{sem:'',dom:''}};
  const tpl=[
    {n:'PADARIA',q:6,h:P,min:{sem:{A:2,I:0,F:2},dom:{A:1,I:0,F:2}},prio:'F'},
    {n:'AÇOUGUE',q:4,h:P,min:{sem:{A:2,I:0,F:2},dom:{A:1,I:1,F:1}},prio:'F'},
    {n:'CAIXA',q:4,h:C,min:{sem:{A:1,I:0,F:2},dom:{A:1,I:0,F:2}},prio:'A'},
    {n:'REPOSIÇÃO',q:1,h:R,min:{sem:{A:1,I:0,F:0},dom:{A:0,I:0,F:0}},prio:'A'}];
  // nome, setor, folga semanal, compensatória (1=seg..6=sáb), rodízio, turno semana, turno domingo, prioridade interm.
  const ppl=[['DENISE',0,3,5,'FA','A','A'],['VERIDIANA',0,2,4,'FB','A','A'],['ALINE',0,2,4,'FA','I','F',1],['FLAVIA',0,3,5,'FB','I','F',2],['FUN5',0,4,1,'FA','F','F'],['FUN6',0,5,1,'FB','F','F'],
    ['FABRICIO',1,2,4,'MA','A','A'],['RAMON',1,1,3,'MB','F','I'],['RENAN',1,3,5,'MC','A','F'],['RICARDO',1,4,6,'MC','F','F'],
    ['CAROLINE',2,4,1,'FA','A','A'],['GABRIELA',2,3,5,'FB','I','I',1],['FUNC3',2,2,5,'FA','I','I',2],['FUNC4',2,3,1,'FB','F','F'],['VALDIR',3,1,3,'MA','A','A']];
  const nomes={l1:['ROSANGELA','PATRICIA','CAMILA','JESSICA','LUCIANA','TATIANE','ANDERSON','MARCELO','DIEGO','EDSON','SIMONE','BRUNA','KARINA','DANIELA','CLAUDIO'],
    l7:['ELAINE','SANDRA','MICHELE','FERNANDA','PRISCILA','ADRIANA','LEANDRO','RODRIGO','THIAGO','WAGNER','LETICIA','VANESSA','MONICA','RAQUEL','JOSE CARLOS']};
  const S={lojas:[{id:'l1',nome:'Loja 01',cidade:'Exemplo',cod:'01'},{id:'l3',nome:'Loja 03',cidade:'Dados da planilha',cod:'03'},{id:'l7',nome:'Loja 07',cidade:'Exemplo',cod:'07'}],
    setores:[],func:[],occ:{},ref:'2026-12-06',hist:[],
    fer:[{id:uid(),data:'2026-12-24',nome:'Véspera de Natal',tipo:'Data especial',lojas:'all',fechada:false,hor:{A:'',I:'09:00-13:00-14:00-17:00',F:'11:15-14:30-15:30-19:00'},obs:'Loja fecha às 19h'},
      {id:uid(),data:'2026-12-25',nome:'Natal',tipo:'Nacional',lojas:'all',fechada:true,hor:{A:'',I:'',F:''},obs:''},
      {id:uid(),data:'2026-12-31',nome:'Véspera de Ano-Novo',tipo:'Data especial',lojas:'all',fechada:false,hor:{A:'',I:'09:00-13:00-14:00-17:00',F:'11:15-14:30-15:30-19:00'},obs:'Loja fecha às 19h'},
      {id:uid(),data:'2027-01-01',nome:'Confraternização Universal',tipo:'Nacional',lojas:'all',fechada:false,hor:{A:'08:00-12:00-13:00-15:00',I:'',F:'10:00-13:00-14:00-17:00'},obs:'Abre das 8h às 17h'}]};
  for(const l of S.lojas){
    const ids=tpl.map((t,i)=>{const id=l.id+'s'+i;S.setores.push({id,lojaId:l.id,nome:t.n,quadro:t.q+(l.id==='l7'&&i===2?1:0),h:JSON.parse(JSON.stringify(t.h)),min:JSON.parse(JSON.stringify(t.min)),prio:t.prio});return id});
    ppl.forEach((p,i)=>S.func.push({id:l.id+'f'+i,lojaId:l.id,nome:l.id==='l3'?p[0]:nomes[l.id][i],mat:String(l.cod)+pad(i+11)+'0',setorId:ids[p[1]],fs:p[2],fc:p[3],rod:p[4],tSem:p[5],tDom:p[6],pri:p[7]||null,adm:'2024-0'+(1+i%9)+'-1'+(i%9),status:'ativo'}));
  }
  S.func.push({id:'d1',lojaId:'l3',nome:'MARCOS VIEIRA',mat:'031940',setorId:'l3s1',fs:2,fc:4,rod:'MB',tSem:'A',tDom:'A',pri:null,adm:'2023-03-01',status:'desligado',desl:{data:'2026-10-15',motivo:'Pedido de demissão'}});
  S.func.push({id:'d2',lojaId:'l3',nome:'JULIANA ROCHA',mat:'031950',setorId:'l3s2',fs:3,fc:5,rod:'FA',tSem:'F',tDom:'F',pri:null,adm:'2026-08-24',status:'desligado',desl:{data:'2026-11-21',motivo:'Término do contrato de experiência'}});
  S.occ['l3f0|2026-12-10']='AT';S.occ['l3f10|2026-12-17']='FA';
  S.hist=[{t:'04/12/2026 09:12',u:'Fábio',m:'Cadastrou o feriado Confraternização Universal (01/01/2027)'},{t:'03/12/2026 17:40',u:'Fábio',m:'Lançou falta de CAROLINE em 17/12/2026'},{t:'03/12/2026 16:05',u:'Fábio',m:'Lançou atestado de DENISE em 10/12/2026'},{t:'02/12/2026 11:30',u:'Fábio',m:'Importou setores e funcionários da planilha da Loja 03'}];
  S.loja='l3';seedExp(S);S.cand=seedCand();
  return S;
}
let S;const NV=await nuvem.iniciar(()=>seed());let NV_US=null;
if(NV){S=NV.S;try{S.loja=(JSON.parse(localStorage.getItem('kostta-rh-v1'))||{}).loja}catch(e){}}
else{try{S=JSON.parse(localStorage.getItem('kostta-rh-v1')||localStorage.getItem('kostta-escala-v1'))}catch(e){S=null}
if(!S||!S.lojas)S=seed();}
const norm=()=>{if(!S.cand){S.cand=seedCand();seedExp(S)}S.contatos=S.contatos||{dir:{nome:'Diretoria',zap:''}};S.lojas.forEach(l=>{l.ger=l.ger||{nome:'Gerência '+l.nome,zap:''}});S.he=S.he||{};S.hdia=S.hdia||{};S.aj=S.aj||{};S.ajustes=S.ajustes||[];S.versoes=S.versoes||[];migrarHorarios();if(!S.org){S.org=[];S.lojas.forEach(l=>orgPadrao(l.id))}if(!S.evSeed){S.evSeed=1;if(S.lojas.some(l=>l.id==='l3'))S.fer.push({id:uid(),data:'2026-12-14',nome:'Inventário anual',tipo:'Evento da loja',lojas:'l3',fechada:false,hor:{A:'',I:'',F:''},obs:'Contagem após o fechamento; reforço no fechamento'})}S.usuarios=S.usuarios||[{id:'u1',nome:'Fábio',email:'rh@kostta.example',nivel:'rh',lojas:'all'},{id:'u2',nome:'Diretoria Kostta',email:'diretoria@kostta.example',nivel:'dir',lojas:'all'},...S.lojas.map((l,i)=>({id:'u'+(3+i),nome:'Gerência '+l.nome,email:'gerencia'+(l.cod||i)+'@kostta.example',nivel:'ger',lojas:l.id}))]};norm();
let VER=0;
const UI={modo:'setor',colab:'',perfil:'editor',mes:new Date(TODAY.getFullYear(),TODAY.getMonth(),1),setor:'',dia:TK,busca:'',fsetor:''};
function TUR(id){return (S.turnos||[]).find(t=>t.id===id)}
function syncTurnos(){S.turnos=S.turnos||[];for(const t of ['A','I','F']){if(!S.turnos.some(x=>x.id==='t'+t))S.turnos.unshift({id:'t'+t,nome:PAPEL[t],sigla:t,papel:t,base:true});const b=TUR('t'+t);TURNO[t]=b.nome;LBL[t]=b.nome;NA[t]=b.nome===PAPEL[t]?NA0[t]:'no turno '+b.nome}
  S.turnos.sort((a,b)=>'AIF'.indexOf(a.papel)-'AIF'.indexOf(b.papel)||(b.base?1:0)-(a.base?1:0));
  for(const h of S.horarios||[]){if(!h.turnoId||!TUR(h.turnoId))h.turnoId='t'+h.turno;h.turno=TUR(h.turnoId).papel}}
const turNome=h=>h&&TUR(h.turnoId)?TUR(h.turnoId).nome:'';
const turOpts=()=>S.turnos.map(t=>[t.id,t.nome+(t.base?'':' (conta como '+PAPEL[t.papel].toLowerCase()+')')]);
function HOR(id){return S.horarios.find(h=>h.id===id)}
function horL(){return S.horarios.filter(h=>h.lojaId===S.loja).sort((a,b)=>S.turnos.findIndex(t=>t.id===a.turnoId)-S.turnos.findIndex(t=>t.id===b.turnoId)||(a.sem<b.sem?-1:1))}
function ini(h){return (h||'').split('-')[0]||''}
function syncH(){for(const st of S.setores){st.hor=st.hor||{A:'',I:'',F:''};st.h={};for(const t of ['A','I','F']){const H=HOR(st.hor[t]);st.h[t]=H?{sem:H.sem,dom:H.dom}:{sem:'',dom:''}}}}
function migrarHorarios(){
  S.horarios=S.horarios||[];syncTurnos();
  for(const st of S.setores){if(st.hor)continue;st.hor={A:'',I:'',F:''};
    for(const t of ['A','I','F']){const h=st.h&&st.h[t];if(!h||!(h.sem||h.dom))continue;
      let H=S.horarios.find(x=>x.lojaId===st.lojaId&&x.turno===t&&x.sem===h.sem&&x.dom===h.dom);
      if(!H){let nome=TURNO[t]+' '+ini(h.sem||h.dom)+(h.dom&&h.sem&&ini(h.dom)!==ini(h.sem)?' · dom. '+ini(h.dom):'');const n0=nome;let k=2;while(S.horarios.some(x=>x.lojaId===st.lojaId&&x.nome===nome))nome=n0+' ('+(k++)+')';H={id:uid(),lojaId:st.lojaId,nome,turno:t,turnoId:'t'+t,sem:h.sem,dom:h.dom};S.horarios.push(H)}
      st.hor[t]=H.id}}
  for(const f of S.func){const st=S.setores.find(x=>x.id===f.setorId);if(!st)continue;if(f.hSem===undefined)f.hSem=st.hor[f.tSem]||'';if(f.hDom===undefined)f.hDom=st.hor[f.tDom]||''}
  syncH();
}
const horaF=(f,s,t,d,fe)=>{const sun=d.getDay()===0,H=HOR(sun?f.hDom:f.hSem);if(fe&&fe.hor&&fe.hor[t])return fe.hor[t];if(H&&H.turno===t)return (sun?H.dom:H.sem)||H.sem;return hora(s,t,d,fe)};
const MQ=matchMedia('(max-width:760px)');
const isRO=()=>UI.perfil!=='editor'||MQ.matches;
const PERF={editor:{nome:'Gerente de RH',msg:'Gerente de RH (editor): altera escalas, cadastros e perfis de todas as lojas.'},diretoria:{nome:'Diretoria',msg:'Diretoria: consulta todas as lojas e relatórios, sem alterar.'},gerente:{nome:'Gerente de loja',msg:'Gerente da Loja 03: consulta a própria loja, sem alterar.'}};
const persist=()=>{try{localStorage.setItem('kostta-rh-v1',JSON.stringify(S))}catch(e){}if(NV){NV_US=S.usuarios;nuvem.salvar(S)}};
const nvUsuarios=()=>{if(NV&&NV_US)S.usuarios=NV_US.slice()};
if(NV){NV_US=S.usuarios;UI.perfil=NV.perfil;if(NV.acesso.nivel==='ger'&&NV.acesso.loja_id)S.loja=NV.acesso.loja_id;if(!S.lojas.some(l=>l.id===S.loja))S.loja=S.lojas[0]&&S.lojas[0].id;
  nuvem.quandoMudarFora(x=>{const l=S.loja;S=x;S.loja=l;norm();NV_US=S.usuarios;try{localStorage.setItem('kostta-rh-v1',JSON.stringify(S))}catch(e){}VER++;render()})}
let UNDO=[],SNAP=null,DIRTY=0;
const save=()=>{VER++;if(!DIRTY)persist()};
const foto=()=>JSON.stringify({occ:S.occ,he:S.he,aj:S.aj,ajustes:S.ajustes,hist:S.hist,func:S.func,versoes:S.versoes});
const antes=()=>{const x=foto();if(!DIRTY)SNAP=x;UNDO.push(x);DIRTY++};
const restaurar=x=>{Object.assign(S,JSON.parse(x));VER++};
const log=m=>{S.hist.unshift({t:stamp(),u:(NV&&(NV.acesso.nome||NV.acesso.email))||'Fábio',m});save()};

/* ---------- regras ---------- */
const visLojas=()=>{if(UI.perfil!=='gerente')return S.lojas;const v=S.lojas.filter(l=>l.id===(NV&&NV.acesso.loja_id||'l3'));return v.length?v:S.lojas.slice(0,1)};
const loja=()=>S.lojas.find(l=>l.id===S.loja)||S.lojas[0];
const setoresL=()=>S.setores.filter(s=>s.lojaId===S.loja);
const setor=id=>S.setores.find(s=>s.id===id);
const ativos=sid=>S.func.filter(f=>f.setorId===sid&&f.status==='ativo');
const ferOf=k=>S.fer.find(x=>x.data===k&&x.tipo!=='Evento da loja'&&(x.lojas==='all'||x.lojas===S.loja));
const TS=s=>['A','I','F'].filter(t=>s.h[t]&&(s.h[t].sem||s.h[t].dom));
const semDomF=f=>{const H=HOR(f.hSem);return !!(H&&H.semDom)};
function worksSun(f,sun){
  if(f.rod==='ND'||semDomF(f))return false;
  const k=Math.round((sun-parse(S.ref))/864e5/7);
  const m2=((k%2)+2)%2,m3=((k%3)+3)%3;
  return {FA:m2===0,FB:m2===1,MA:m3!==2,MB:m3!==1,MC:m3!==0}[f.rod];
}
function expInfo(f){
  if(!f.exp||!f.adm||f.exp.d90==='efetivado')return null;
  const a=parse(f.adm),v30=addD(a,29),v90=addD(a,89),e=f.exp;
  if(e.d30==='nao')return {etapa:30,venc:v30,dec:'nao',v30,v90};
  if(e.d90==='nao')return {etapa:90,venc:v90,dec:'nao',v30,v90};
  const etapa=e.d30==='pendente'?30:90,venc=etapa===30?v30:v90;
  return {etapa,venc,dec:'pendente',v30,v90,dias:Math.round((venc-TODAY)/864e5)};
}
function base(f,d){
  const w=d.getDay();
  if(w===0)return worksSun(f,d)?f.tDom:'FD';
  if(w===f.fs)return 'FS';
  if(w===f.fc&&worksSun(f,addD(d,7-w)))return 'FC';
  return f.tSem;
}
function hora(s,t,d,fe){const sun=d.getDay()===0;return (fe&&fe.hor&&fe.hor[t])||s.h[t][sun?'dom':'sem']||s.h[t].sem}
// Horário especial do dia: um horário do Quadro (id) ou digitado no próprio dia ({turno,h})
const hdOf=v=>{if(!v)return null;if(typeof v==='object')return {turno:v.turno,sem:v.h,dom:v.h,nome:'horário do dia',sigla:v.sigla||'ESP'};const H=HOR(v);return H&&{...H,sigla:(TUR(H.turnoId)||{}).sigla||H.turno}};
// Descanso entre jornadas (regra das 11h): fim de uma jornada até o início da seguinte, em minutos
const descanso=(h1,h2)=>{if(!h1||!h2)return Infinity;const a=h1.split('-'),b=h2.split('-');return 1440-hm(a[a.length-1])+hm(b[0])};
// Horário que a pessoa tem no dia pela regra e pelos lançamentos, antes do remanejamento automático
function plano(f,s,d){const k=key(d),fe=ferOf(k),ex=expInfo(f);if(ex&&d>ex.venc&&ex.dec==='nao')return '';if(fe&&fe.fechada)return '';
  let code=S.occ[f.id+'|'+k]||base(f,d);if(!WORK.has(code))return '';const HD=hdOf((S.hdia||{})[f.id+'|'+k]);if(HD)code=HD.turno;let h=HD?((d.getDay()===0?HD.dom:HD.sem)||HD.sem):horaF(f,s,code,d,fe);const he=S.he[f.id+'|'+k];
  if(he&&h&&he.t!==code){const p=h.split('-');if(he.ini)p[0]=he.ini;if(he.fim)p[p.length-1]=he.fim;h=p.join('-')}return h}
function day(s,d,nivel=0){
  const k=key(d),sun=d.getDay()===0,fe=ferOf(k),fs=ativos(s.id);
  const mins=fe&&fe.fechada?{A:0,I:0,F:0}:s.min[sun?'dom':'sem'];
  const cells={},cnt={A:0,I:0,F:0};
  for(const f of fs){
    const o=S.occ[f.id+'|'+k];let code,manual=false;
    const ex=expInfo(f),pos=ex&&d>ex.venc;
    if(pos&&ex.dec==='nao')code='DES';else if(fe&&fe.fechada)code='FER';else if(o){code=o;manual=true}else code=base(f,d);
    const HD=WORK.has(code)&&S.hdia&&hdOf(S.hdia[f.id+'|'+k]);if(HD){code=HD.turno;manual=true}
    cells[f.id]={code,manual,hd:HD||null};if(pos&&ex.dec==='pendente'&&WORK.has(code))cells[f.id].risk=ex;if(WORK.has(code))cnt[code]++;
    const he=S.he[f.id+'|'+k];if(he&&WORK.has(code)&&he.t!==code){cells[f.id].he=he;cnt[he.t]++}
  }
  const order=['A','F'].filter(t=>cnt[t]<(mins[t]||0)).sort((a,b)=>(b===s.prio)-(a===s.prio));
  const avail=fs.filter(f=>cells[f.id].code==='I'&&!cells[f.id].manual&&!cells[f.id].he).sort((a,b)=>(a.pri||9)-(b.pri||9));
  const moves=[],bloq=[];
  for(const t of order){
    while(cnt[t]<mins[t]){
      const pref=t==='A'?1:2,ok=avail,i=ok.findIndex(f=>f.pri===pref),f=ok[i>=0?i:0];
      if(!f)break;avail.splice(avail.indexOf(f),1);
      const c=cells[f.id];c.code=t;c.moved=true;cnt.I--;cnt[t]++;
      const ausF=fs.filter(x=>x!==f&&(sun?x.tDom:x.tSem)===t&&!WORK.has(cells[x.id].code));
      const aus=ausF.map(x=>x.nome+' ('+LBL[cells[x.id].code].toLowerCase()+')');
      const cat=ausF.some(x=>['FA','AT','FE'].includes(cells[x.id].code))?'aus':ausF.length?'folga':'quadro';
      c.motivo=`${f.nome} vai do Intermediário para ${TURNO[t]}`+(aus.length?`, cobrindo ${aus.join(' e ')}`:'')+(f.pri===pref?'.':`. O intermediário ${pref} não estava disponível.`);
      moves.push({f,t,txt:c.motivo,cat});
    }
  }
  for(const f of fs){const c=cells[f.id];c.hor=WORK.has(c.code)?(c.hd&&!c.moved?((sun?c.hd.dom:c.hd.sem)||c.hd.sem):horaF(f,s,c.code,d,fe)):'';if(c.he&&c.hor){const p=c.hor.split('-');if(c.he.ini)p[0]=c.he.ini;if(c.he.fim)p[p.length-1]=c.he.fim;c.hor=p.join('-')}}
  const cov={};for(const t of TS(s))cov[t]=[cnt[t],mins[t]||0,fs.filter(f=>cells[f.id].risk&&cells[f.id].code===t).length];
  return {k,d,sun,fe,cells,cov,moves,bloq};
}
const monthDays=m=>{const a=[];for(let d=new Date(m);d.getMonth()===m.getMonth();d=addD(d,1))a.push(d);return a};
function monthStats(m,ds){
  let gaps=0,moves=0;const ev=[];
  for(const s of setoresL())for(const d of (ds||monthDays(m))){
    const r=day(s,d);moves+=r.moves.length;
    r.moves.forEach(x=>ev.push({d,s,kind:'mv',txt:x.txt,cat:x.cat,f:x.f,t:x.t}));
    for(const t in r.cov){const [n,mi]=r.cov[t];if(n<mi){gaps++;const bl=[...new Map(r.bloq.filter(b=>b.t===t).map(b=>[b.f.id,b])).values()];ev.push({d,s,kind:'gap',t,n,mi,txt:`${TURNO[t]} com ${n} de ${mi} pessoas e sem intermediário disponível para cobrir.`+(bl.length?` ${bl.map(b=>`${b.f.nome} não pôde cobrir: teria só ${fmtMin(b.m)} de descanso`).join('; ')} (mínimo ${LIM.inter}h).`:'')})}}
  }
  return {gaps,moves,ev};
}
function sunGroups(d){
  const k=Math.round((d-parse(S.ref))/864e5/7),m2=((k%2)+2)%2,m3=((k%3)+3)%3;
  return 'F'+(m2?'B':'A')+'·M'+['AB','AC','BC'][m3];
}


/* ---------- assistente de ajuste ---------- */
const LIM={seguidos:6,inter:11,he:90,aviso:2,exp:15};

const naDia=d=>(d.getDay()===6||d.getDay()===0?'no ':'na ')+DOWL[d.getDay()].toLowerCase();
const mkey=m=>m.getFullYear()+'-'+pad(m.getMonth()+1);
const perDays=()=>{if(!UI.per)return monthDays(UI.mes);const a=[];for(let d=UI.per.ini;d<=UI.per.fim;d=addD(d,1))a.push(d);return a};
const perTxt=()=>UI.per?`${br(key(UI.per.ini))} a ${br(key(UI.per.fim))}`:`${MES[UI.mes.getMonth()]} de ${UI.mes.getFullYear()}`;
const perDe=()=>UI.per?'de '+perTxt():'de '+MES[UI.mes.getMonth()];
const perMeses=()=>[...new Set(perDays().map(d=>mkey(d)))];
const perNav=()=>`<div class="ctl pnav"><button class="btn ghost sm" data-act="mes" data-v="-1" aria-label="Período anterior">‹</button><b class="plab">${perTxt()}</b><button class="btn ghost sm" data-act="mes" data-v="1" aria-label="Próximo período">›</button>${UI.perOpen?`<span class="pform"><label>De<input type="date" id="pini" value="${key(UI.per?UI.per.ini:perDays()[0])}"></label><label>Até<input type="date" id="pfim" value="${key(UI.per?UI.per.fim:perDays().at(-1))}"></label><button class="btn sm" data-act="peraplicar">Aplicar</button>${UI.per?'<button class="link" data-act="permes">Voltar ao mês</button>':''}</span>`:`<button class="link" data-act="perabrir">${UI.per?'Mudar período':'Escolher período'}</button>`}</div>`;
const hm=h=>{const p=h.split(':').map(Number);return p[0]*60+p[1]};
function jorn(f,d){const c=day(setor(f.setorId),d).cells[f.id];if(!c||!WORK.has(c.code)||!c.hor)return null;const p=c.hor.split('-');return [hm(p[0]),hm(p[p.length-1])]}
function violas(f,ds){
  const t=ds.map(d=>+d),hi=addD(new Date(Math.max(...t)),6);
  let run=0,prev=null,v=0;
  for(let d=addD(new Date(Math.min(...t)),-6);d<=hi;d=addD(d,1)){const j=jorn(f,d);
    if(j){run++;if(run>LIM.seguidos)v++;if(prev&&(1440-prev[1]+j[0])<LIM.inter*60)v++;prev=j}else{run=0;prev=null}}
  return v;
}
function quebras(s,days,ant){const out=[];for(const f of ativos(s.id))days.forEach((r,i)=>{const c=r.cells[f.id];if(!c||!WORK.has(c.code))return;const m=descanso(((i?days[i-1]:ant).cells[f.id]||{}).hor,c.hor);if(m<LIM.inter*60)out.push({f,d:r.d,m})});return out}
function gapsOf(s,ds){const g=[];for(const d of ds){const r=day(s,d);for(const t in r.cov){const [n,m]=r.cov[t];if(n<m)g.push({s,d,t,n,m,k:r.k})}}return g}
function simular(ch,fn){const prev=ch.map(([f,d])=>{const k=f.id+'|'+key(d);return [k,S.occ[k],S.he[k]]});ch.forEach(([f,d,c,he])=>{const k=f.id+'|'+key(d);if(c)S.occ[k]=c;if(he)S.he[k]=he});try{return fn()}finally{prev.reverse().forEach(([k,v,h])=>{if(v===undefined)delete S.occ[k];else S.occ[k]=v;if(h===undefined)delete S.he[k];else S.he[k]=h})}}
function avaliar(s,ch){
  const ds=[...new Set(ch.map(c=>key(c[1])))].map(parse),f=ch[0][0];
  const med=()=>[gapsOf(s,ds).length,violas(f,ds)];
  const a=med(),b=simular(ch,med);
  return {antes:a[0],depois:b[0],ganho:a[0]-b[0],ok:b[1]<=a[1]};
}
function sugestoes(g,primeira){
  const {s,d,t}=g,r=day(s,d),fs=ativos(s.id),out=[],T2=addD(TODAY,2);
  if(d<TODAY)return out;
  const ordem=[...fs].sort((a,b)=>(r.cells[b.id].code==='I')-(r.cells[a.id].code==='I')||(b.tSem==='I')-(a.tSem==='I'));
  const add=(ch,tipo,txt)=>{const ev=avaliar(s,ch);if(ev.ganho>0&&ev.ok){out.push({ch,tipo,txt,ev,s});return !!primeira}return false};
  for(const f of ordem){const c=r.cells[f.id];if(!WORK.has(c.code)||c.code===t||!r.cov[c.code]||c.he)continue;const [n,m]=r.cov[c.code];if(n<=m)continue;
    if(add([[f,d,t]],'turno',`${f.nome} troca ${NA[c.code]} pelo turno de ${TURNO[t].toLowerCase()} ${naDia(d)}, ${brs(d)}. O ${TURNO[c.code].toLowerCase()} segue com ${n-1} de ${m}.`))return out}
  if(d.getDay()!==0&&d>=T2){const mon=addD(d,1-d.getDay());
    for(const f of fs){const c=r.cells[f.id];if(!['FS','FC'].includes(c.code)||c.manual||!(f.tSem===t||f.tSem==='I'))continue;
      for(let i=0;i<6;i++){const d2=addD(mon,i);if(key(d2)===r.k||d2<T2)continue;const c2=day(s,d2).cells[f.id];if(!WORK.has(c2.code)||c2.manual)continue;
        if(add([[f,d,t],[f,d2,c.code]],'folga',`${f.nome} trabalha ${naDia(d)}, ${brs(d)}, ${NA[t]}, e passa a ${LBL[c.code].toLowerCase()} para ${DOWL[d2.getDay()].toLowerCase()}, ${brs(d2)}.`))return out}}}
  const pi=x=>x.tipo==='turno'&&x.ch[0][0].tSem==='I'?0:x.tipo==='turno'?1:2;
  return out.sort((a,b)=>b.ev.ganho-a.ev.ganho||pi(a)-pi(b)).slice(0,5);
}
const fmtMin=m=>Math.floor(m/60)+'h'+pad(m%60);
function ultimas(g,primeira){
  const {s,d,t}=g,r=day(s,d),fs=ativos(s.id),out=[],fe=r.fe;
  if(d<TODAY)return out;
  const add=(ch,tipo,txt)=>{const ev=avaliar(s,ch);if(ev.ganho>0&&ev.ok){out.push({ch,tipo,txt,ev,s});return !!primeira}return false};
  if(t!=='I'){const alvo=hora(s,t,d,fe).split('-');
    for(const f of [...fs].sort((a,b)=>(r.cells[b.id].code==='I')-(r.cells[a.id].code==='I'))){const c=r.cells[f.id];if(!WORK.has(c.code)||c.code===t||c.he||!c.hor)continue;const p=c.hor.split('-');
      const ex=t==='A'?hm(p[0])-hm(alvo[0]):hm(alvo[alvo.length-1])-hm(p[p.length-1]);if(ex<=0||ex>LIM.he)continue;
      const he=t==='A'?{t,ini:alvo[0],min:ex}:{t,fim:alvo[alvo.length-1],min:ex};
      if(add([[f,d,null,he]],'he',`Hora extra: ${f.nome} ${t==='A'?`entra às ${alvo[0]} em vez de ${p[0]}`:`sai às ${alvo[alvo.length-1]} em vez de ${p[p.length-1]}`} ${naDia(d)}, ${brs(d)}, e cobre ${t==='A'?'a abertura':'o fechamento'} (+${fmtMin(ex)}).`))return out}}
  // Trabalho na folga (dobra) não é sugerido: regra do RH (05/12/2026).
  return out.sort((a,b)=>b.ev.ganho-a.ev.ganho||(a.tipo==='he'?-1:1)).slice(0,4);
}
function aplicar(sg){
  const changes=sg.ch.map(([f,d,c,he])=>{const k=f.id+'|'+key(d),p={k,prev:S.occ[k],prevAj:S.aj[k],prevHe:S.he[k]};if(c)S.occ[k]=c;if(he)S.he[k]=he;S.aj[k]=sg.txt;return p});
  const first=new Date(Math.min(...sg.ch.map(c=>+c[1])));
  S.ajustes.unshift({id:uid(),lojaId:S.loja,mes:mkey(sg.ch[0][1]),setor:sg.s.nome,txt:sg.txt,tipo:sg.tipo,aviso:['folga','dobra'].includes(sg.tipo)?key(addD(first,-LIM.aviso)):'',t:stamp(),changes});
  S.hist.unshift({t:stamp(),u:'Fábio',m:'Ajuste aplicado: '+sg.txt});
}
function desfazer(a){
  a.changes.slice().reverse().forEach(c=>{if(c.prev===undefined)delete S.occ[c.k];else S.occ[c.k]=c.prev;if(c.prevAj===undefined)delete S.aj[c.k];else S.aj[c.k]=c.prevAj;if(c.prevHe===undefined)delete S.he[c.k];else S.he[c.k]=c.prevHe});
  S.ajustes=S.ajustes.filter(x=>x!==a);S.hist.unshift({t:stamp(),u:'Fábio',m:'Desfez ajuste: '+a.txt});
}
function aplicarTodas(ss){let n=0;
  for(let pass=0;pass<4;pass++){let prog=false;
    for(const s of ss)for(const g of gapsOf(s,perDays())){const c=day(s,g.d).cov[g.t];if(c[0]>=c[1])continue;const sg=sugestoes(g,true)[0];if(sg){aplicar(sg);n++;prog=true}}
    if(!prog)break}
  return n;
}
let CK='',CV=null;
function resumoAjuste(ss){
  const ck=VER+'|'+S.loja+'|'+perTxt()+'|'+ss.map(s=>s.id).join();if(ck===CK)return CV;
  const gaps=ss.flatMap(s=>gapsOf(s,perDays())),keys=new Set();
  const ult=new Set(),past=gaps.filter(g=>g.d<TODAY).length;
  gaps.forEach(g=>{const id=g.s.id+'|'+g.k+'|'+g.t;if(sugestoes(g,true).length)keys.add(id);else if(ultimas(g,true).length)ult.add(id)});
  CK=ck;CV={gaps,keys,ult,past,com:keys.size};return CV;
}
function folgaFixa(s){
  const ds=monthDays(UI.mes),antes=gapsOf(s,ds).length,out=[];
  for(const f of ativos(s.id)){const vb=violas(f,[ds[0],ds.at(-1)]);let best=null;
    const nd=f.rod==='ND'||semDomF(f);for(const campo of nd?['fs']:['fs','fc']){const de=f[campo];
      for(let v=1;v<=6;v++){if(v===f.fs||(!nd&&v===f.fc))continue;f[campo]=v;const g=gapsOf(s,ds).length,vv=violas(f,[ds[0],ds.at(-1)]);f[campo]=de;
        if(g<antes&&vv<=vb&&(!best||g<best.depois))best={f,campo,de,para:v,antes,depois:g}}}
    if(best){best.txt=`Mudar a ${best.campo==='fs'?'folga semanal':'folga compensatória'} de ${f.nome} de ${DOWL[best.de].toLowerCase()} para ${DOWL[best.para].toLowerCase()}.`;out.push(best)}}
  return out.sort((a,b)=>a.depois-b.depois).slice(0,4);
}
function reforco(s){
  const ds=monthDays(UI.mes),antes=gapsOf(s,ds).length,passos=[];let atual=antes;
  for(let i=0;i<3&&atual>0;i++){let best=null;
    for(const t of TS(s))for(const rod of Object.keys(ROD).filter(r=>r!=='ND'))for(let fs=1;fs<=6;fs++){const fc=((fs+1)%6)+1;
      const v={id:'virt'+i,lojaId:S.loja,setorId:s.id,nome:'NOVA PESSOA',fs,fc,rod,tSem:t,tDom:t,pri:null,status:'ativo'};
      S.func.push(v);const g=gapsOf(s,ds).length;S.func.pop();
      if(!best||g<best.g)best={v,g,txt:`1 pessoa ${NA[t]}, folga semanal ${DOWL[fs].toLowerCase()}, compensatória ${DOWL[fc].toLowerCase()}, rodízio ${ROD[rod]}`}}
    if(!best||best.g>=atual)break;S.func.push(best.v);passos.push(best);atual=best.g}
  S.func=S.func.filter(f=>!String(f.id).startsWith('virt'));
  return {antes,passos};
}
function impactoExp(f){
  const e=expInfo(f);if(!e)return {extra:0};const s=setor(f.setorId),ds=Array.from({length:30},(_,i)=>addD(e.venc,i+1));
  const a=gapsOf(s,ds).length,old=f.exp[e.etapa===30?'d30':'d90'];f.exp[e.etapa===30?'d30':'d90']='nao';const b=gapsOf(s,ds).length;f.exp[e.etapa===30?'d30':'d90']=old;
  return {extra:b-a};
}
const expLista=()=>S.func.filter(f=>f.lojaId===S.loja&&f.status==='ativo').map(f=>[f,expInfo(f)]).filter(([f,e])=>e).sort((a,b)=>a[1].venc-b[1].venc);
function sig(){let h=0;const str=setoresL().map(s=>monthDays(UI.mes).map(d=>Object.values(day(s,d).cells).map(c=>c.code+(c.hor||'')).join(',')).join('|')).join('#');for(let i=0;i<str.length;i++)h=(h*31+str.charCodeAt(i))|0;return h}
function versao(){const vs=S.versoes.filter(v=>v.lojaId===S.loja&&v.mes===mkey(UI.mes)),last=vs.at(-1);
  if(!last)return {txt:'Rascunho, ainda não finalizada',st:'draft',n:1};
  return sig()===last.sig?{txt:`Versão ${last.n} finalizada em ${last.t}`,st:'ok',last,n:last.n+1}:{txt:`Alterada depois da versão ${last.n} (${last.t}): finalize de novo`,st:'mod',last,n:last.n+1}}

/* ---------- telas ---------- */
const $=s=>document.querySelector(s);
const main=$('#main');
const optSet=(sel,all)=>(all?`<option value="">${all}</option>`:'')+setoresL().map(s=>`<option value="${s.id}"${s.id===sel?' selected':''}>${esc(s.nome)}</option>`).join('');
const mesNav=()=>`<div class="ctl"><button class="btn ghost sm" data-act="mes" data-v="-1" aria-label="Mês anterior">‹</button><b style="min-width:9.5em;text-align:center">${MES[UI.mes.getMonth()]} de ${UI.mes.getFullYear()}</b><button class="btn ghost sm" data-act="mes" data-v="1" aria-label="Próximo mês">›</button></div>`;

const V={};
function testbar(){if(UI.perfil!=='editor'||MQ.matches)return '';
  return `<div class="testbar"><div><b>Testes com o time</b><span>Versão nova? Comece carregando a cópia dos seus cadastros.</span></div><div class="ctl"><label class="btn sm" style="cursor:pointer">Carregar arquivo de dados<input type="file" id="impfile2" accept=".json,application/json" hidden></label><button class="btn ghost sm" data-act="exportar">Baixar cópia</button><button class="btn ghost sm" data-act="dados">Zerar ou restaurar</button></div></div>`}
V.painel=()=>{
  const d=parse(UI.dia),ss=setoresL(),L=loja();const tb=testbar();
  const quadro=ss.reduce((a,s)=>a+s.quadro,0),cad=ss.reduce((a,s)=>a+ativos(s.id).length,0);
  const rows=ss.map(s=>day(s,d));
  const esc_=rows.reduce((a,r)=>a+Object.values(r.cells).filter(c=>WORK.has(c.code)).length,0);
  const st=monthStats(UI.mes,perDays());const pd=perDays(),pi=key(pd[0]),pf=key(pd.at(-1));
  const fe=ferOf(UI.dia);
  const prox=S.fer.filter(x=>x.data>=pi&&x.data<=pf&&(x.lojas==='all'||x.lojas===S.loja)).sort((a,b)=>a.data<b.data?-1:1);
  const hk=h=>{const m=/^(\d\d)\/(\d\d)\/(\d{4})/.exec(h.t);return m?m[3]+'-'+m[2]+'-'+m[1]:''};const histP=S.hist.filter(h=>{const k=hk(h);return !k||(k>=pi&&k<=pf)});
  const col=(s,r,t)=>{
    if(!r.cov[t])return `<div data-l="${TURNO[t]}"><span class="mut">Sem turno</span></div>`;
    const [n,m]=r.cov[t];const fs=ativos(s.id).filter(f=>r.cells[f.id].code===t);
    return `<div data-l="${TURNO[t]}"><div class="cov"><span class="tag ${n<m?'t-bad':'t-ok'}">${n}/${m}</span>${esc(span(hora(s,t,d,r.fe)))}</div><div class="chips">${fs.map(f=>`<span class="chip t-${t}${r.cells[f.id].moved?' mv':''}" title="${esc(r.cells[f.id].motivo||fmtH(r.cells[f.id].hor))}">${esc(f.nome)}${r.cells[f.id].moved?' <small>remanejado</small>':''}</span>`).join('')||'<span class="mut" style="font-size:14px">Ninguém</span>'}</div></div>`};
  return tb+`<div class="head"><div><h1>${esc(L.nome)}: quem trabalha em ${DOWL[d.getDay()].toLowerCase()}, ${br(d)}</h1><p>${fe?`<span class="tag t-bad">${esc(fe.nome)}</span> ${fe.fechada?'Loja fechada.':'Horário especial neste dia.'} `:''}Quadro por setor com a cobertura de cada turno (escalados/mínimo). Remanejamentos aparecem com contorno vermelho.</p></div>
    <div class="ctl"><label for="dia" class="mut" style="font-size:14px">Dia</label><input type="date" id="dia" value="${UI.dia}"><button class="btn ghost sm" data-act="hoje">Hoje</button></div></div>
  <div class="ptot"><span class="mut">Totais do período</span>${perNav()}</div>
  <div class="kpis"><div class="kpi"><b>${quadro}</b><span>Quadro previsto</span></div><div class="kpi${cad!==quadro?' bad':''}"><b>${cad}</b><span>Ativos cadastrados</span></div><div class="kpi${cad!==quadro?' bad':''}"><b>${cad-quadro>0?'+':''}${cad-quadro}</b><span>Diferença do quadro</span></div><div class="kpi"><b>${esc_}</b><span>Escalados no dia</span></div><div class="kpi"><b>${st.moves}</b><span>Remanejamentos no período</span></div><a class="kpi${st.gaps?' bad':''}" href="#relatorio" style="color:inherit;text-decoration:none"><b>${st.gaps}</b><span>Turnos descobertos no período ›</span></a></div>
  <div class="board"><div class="brow hd"><div>Setor</div><div>Abertura</div><div>Intermediário</div><div>Fechamento</div><div>Folgas e ausências</div></div>
  ${rows.map((r,i)=>{const s=ss[i],off=ativos(s.id).filter(f=>!WORK.has(r.cells[f.id].code));
    return `<div class="brow"><div class="sec"><b>${esc(s.nome)}</b><span>${ativos(s.id).length} de ${s.quadro} no quadro</span></div>${['A','I','F'].map(t=>col(s,r,t)).join('')}<div data-l="Folgas e ausências"><div class="chips">${off.map(f=>`<span class="chip off">${esc(f.nome)} <small>${r.cells[f.id].code}</small></span>`).join('')||'<span class="mut" style="font-size:14px">Nenhuma</span>'}</div></div></div>`}).join('')||'<div class="empty">Esta loja ainda não tem setores cadastrados.</div>'}
  </div>
  ${(()=>{const xs=expLista().filter(([f,e])=>e.dec==='nao'||e.dias<=LIM.exp+30);return xs.length&&UI.perfil==='editor'?`<section style="margin-top:32px"><h2>Experiências a vencer</h2><ul class="list exp">${xs.map(([f,e])=>expItem(f,e)).join('')}</ul></section>`:''})()}
  <div class="side"><section><h2>Feriados e eventos do período</h2><ul class="list">${prox.map(x=>`<li><span>${br(x.data)} <span class="mut">${DOW[parse(x.data).getDay()]}</span></span><span><b>${esc(x.nome)}</b><br><span class="mut" style="font-size:14px">${x.fechada?'Loja fechada':x.tipo==='Evento da loja'?'Evento da loja':'Horário especial'}${x.obs?' · '+esc(x.obs):''}</span></span></li>`).join('')||'<li>Nenhum feriado ou evento neste período.</li>'}</ul><p style="margin:8px 0 0"><a href="#feriados" style="color:var(--brand-ink);font-weight:600">Abrir o calendário ›</a></p></section>
  <section><h2>Alterações no período</h2><ul class="list">${histP.slice(0,8).map(h=>`<li><span>${esc(h.t)}</span><span>${esc(h.m)} <span class="mut">· ${esc(h.u)}</span></span></li>`).join('')||'<li>Nenhuma alteração neste período.</li>'}</ul></section></div>`;
};

function grid(s,o={}){
  const keys=o.keys||new Set();
  const days=perDays().map(d=>day(s,d)),fs=ativos(s.id),ant=day(s,addD(days[0].d,-1));
  const qb=quebras(s,days,ant);
  const hrs=['sem','dom'].map(w=>`<span><b style="color:var(--ink)">${w==='sem'?'Seg. a sáb.':'Domingo'}</b></span>`+TS(s).map(t=>`<span><span class="tag t-${t}">${t}</span>${esc(fmtH(s.h[t][w]))||'sem horário'}</span>`).join('')).join('<span style="flex-basis:100%;height:0"></span>');
  const gp={};days.forEach(r=>{for(const t in r.cov)if(r.cov[t][0]<r.cov[t][1])gp[t]=(gp[t]||0)+1});
  const mvn=days.reduce((a,r)=>a+r.moves.length,0);
  const alert=Object.keys(gp).length?`<div class="alert"><b>Quadro insuficiente:</b> ${Object.entries(gp).map(([t,n])=>`${TURNO[t].toLowerCase()} abaixo do mínimo em ${n} ${n>1?'dias':'dia'}`).join(', ')}, mesmo depois de ${mvn} remanejamentos. Sem intermediário disponível para cobrir. <a href="#relatorio">Ver relatório</a></div>`:'';
  const exps=fs.map(f=>[f,expInfo(f)]).filter(([f,e])=>e&&e.venc<=days[days.length-1].d&&e.venc>=addD(days[0].d,-1));
  const expAlert=UI.perfil!=='editor'?'':exps.map(([f,e])=>{const im=impactoExp(f);return `<div class="alert warn"><b>Experiência de ${esc(f.nome)}:</b> o prazo de ${e.etapa} dias vence em ${br(e.venc)}${e.dec==='nao'?', sem renovação. A pessoa sai da escala depois dessa data':' sem decisão. Os dias seguintes aparecem hachurados em laranja'}${im.extra>0?`; sem ela, ${im.extra} ${im.extra>1?'turnos ficam':'turno fica'} abaixo do mínimo nos 30 dias seguintes`:''}. <a href="#funcionarios">Decidir</a></div>`}).join('');
  const restAlert=qb.length?`<div class="alert"><b>Descanso menor que ${LIM.inter}h entre jornadas:</b> ${qb.slice(0,4).map(x=>`${esc(x.f.nome)} em ${brs(x.d)} (${fmtMin(x.m)})`).join(', ')}${qb.length>4?` e mais ${qb.length-4}`:''}. Os dias aparecem com uma faixa vermelha embaixo. Para ajustar, clique no dia e escolha um horário especial ou outro turno.</div>`:'';
  return `<section class="setor"><div class="shead"><h2>${esc(s.nome)}</h2><small>${fs.length} de ${s.quadro} no quadro · prioridade de cobertura: ${TURNO[s.prio]}</small></div>${alert}${restAlert}${expAlert}<div class="hrs">${hrs}</div>
  <div class="scroll"><table class="g"><thead><tr><th class="nm">Funcionário</th>${days.map(r=>`<th class="d${r.sun?' sun':''}${r.fe?' fer':''}${r.k===TK?' hoje':''}${Object.values(r.cov).some(c=>c[0]<c[1])?' gd':''}"${r.fe?` data-act="fer" data-id="${r.fe.id}" title="${esc(r.fe.nome)}: ${r.fe.fechada?'loja fechada':'horário especial'}" tabindex="0"`:''}>${DOW[r.d.getDay()]}<b>${r.d.getDate()}</b></th>`).join('')}</tr></thead><tbody>
  ${TS(s).map(t=>`<tr class="cv"><th class="nm">${TURNO[t]}</th>${days.map(r=>{const [n,m]=r.cov[t];if(n>=m){const rk=r.cov[t][2];return rk&&n-rk<m?`<td class="risk" title="Em risco: experiência vence sem decisão; sem a pessoa fica ${n-rk} de ${m}">${n}/${m}</td>`:`<td>${n}/${m}</td>`}if(o.ro)return `<td class="bad">${n}/${m}!</td>`;const gid=s.id+'|'+r.k+'|'+t,sg=keys.has(gid),ul=o.ult&&o.ult.has(gid);return `<td class="bad gap${sg?'':ul?' ult':' nosug'}" data-act="gap" data-s="${s.id}" data-k="${r.k}" data-t="${t}" tabindex="0" title="${sg?'Clique para ver as sugestões de ajuste':ul?'Só com hora extra (até 1h30)':'Sem solução: falta de pessoas no quadro ou dia já passou'}">${n}/${m}</td>`}).join('')}</tr>`).join('')}
  <tr class="rod"><th class="nm" style="font-size:13px;color:var(--mut)">Rodízio no domingo</th>${days.map(r=>`<td>${r.sun?sunGroups(r.d).replace('·','<br>'):''}</td>`).join('')}</tr>
  ${fs.map(f=>`<tr><th class="nm"><b>${esc(f.nome)}</b><small>${semDomF(f)?'Sem domingo':ROD[f.rod]} · ${esc(turNome(HOR(f.hSem))||TURNO[f.tSem])}${f.pri?' '+f.pri:''}</small></th>${days.map((r,i)=>{const c=r.cells[f.id];const aj=S.aj[f.id+'|'+r.k];const dsc=WORK.has(c.code)?descanso(((i?days[i-1]:ant).cells[f.id]||{}).hor,c.hor):Infinity,rq=dsc<LIM.inter*60;const tip=[rq?`Descanso de ${fmtMin(dsc)} desde a jornada anterior: menor que ${LIM.inter}h`:'',LBL[c.code],c.risk?`Experiência de ${c.risk.etapa} dias venceu em ${br(c.risk.venc)} sem decisão`:'',c.hor?fmtH(c.hor):'',c.motivo||'',c.hd?'Horário especial'+(c.hd.nome==='horário do dia'?' do dia':': '+c.hd.nome)+' ('+c.hd.sigla+')':'',aj?'Ajuste: '+aj:c.manual&&!c.hd?'Lançado manualmente':'',r.fe?r.fe.nome:''].filter(Boolean).join(' · ');return `<td class="c c-${c.code}${c.risk?' rk':''}${c.moved?' mv':''}${c.manual&&!aj?' man':''}${aj?' aj':''}${rq?' rest':''}${r.fe?' fercol':''}"${o.ro?'':' data-act="cell"'} data-f="${f.id}" data-k="${r.k}" title="${esc(tip)}">${(()=>{if(c.hd&&!c.moved&&WORK.has(c.code))return esc(c.hd.sigla);if(!WORK.has(c.code)||c.moved)return c.code;const H=HOR(r.sun?f.hDom:f.hSem);return H&&H.turno===c.code?esc(TUR(H.turnoId).sigla):c.code})()}</td>`}).join('')}</tr>`).join('')||`<tr><td colspan="${days.length+1}" class="mut" style="text-align:left;padding:14px 0">Nenhum funcionário ativo neste setor.</td></tr>`}
  </tbody></table></div></section>`;
}
V.escala=()=>{
  const ss=UI.setor?[setor(UI.setor)].filter(Boolean):setoresL();
  const st=monthStats(UI.mes,perDays());
  const evs=st.ev.filter(e=>!UI.setor||e.s.id===UI.setor);
  const li=e=>`<li><span>${DOW[e.d.getDay()]} ${brs(e.d)}</span><span><b>${esc(e.s.nome)}</b> · ${esc(e.txt)}</span></li>`;
  const RA=resumoAjuste(ss),aj=S.ajustes.filter(a=>a.lojaId===S.loja&&perMeses().includes(a.mes)),v=versao(),gn=RA.gaps.length,ul=RA.ult.size,sem=gn-RA.com-ul-RA.past;
  let riscos=0;ss.forEach(s=>perDays().forEach(d=>{const r=day(s,d);for(const t in r.cov){const [n,m,k]=r.cov[t];if(n>=m&&k&&n-k<m)riscos++}}));
  const asst=ss.length?`<div class="steps"><div class="st ${gn?'warn':'done'}"><span>1</span><div><b>Revisar</b><small>${gn?`${gn} turnos descobertos, em vermelho na linha de cobertura`:'Todos os turnos cobertos'}${riscos?` · ${riscos} em risco por experiência a vencer (laranja)`:''}</small></div></div>
  <div class="st ${RA.com?'warn':'done'}"><span>2</span><div><b>Ajustar</b><small>${RA.com?`${RA.com} com sugestão de troca`:'Nenhuma troca pendente'}${ul?` · ${ul} só com hora extra (contorno)`:''}${sem?` · ${sem} só com reforço de quadro (hachurados)`:''}${RA.past?` · ${RA.past} em dias que já passaram`:''}${aj.length?` · ${aj.length} ajustes aplicados`:''}</small></div></div>
  <div class="st ${v.st==='ok'?'done':''}"><span>3</span><div><b>Finalizar e entregar</b><small>${esc(v.txt)}</small></div></div></div>
  <div class="ctl asst" data-edit>${RA.com?`<button class="btn red" data-act="todas">Aplicar as ${RA.com} sugestões</button>`:''}<button class="btn ghost" data-act="quadro">Analisar folgas fixas e quadro</button><button class="btn" data-act="finalizar">Finalizar escala de ${MES[UI.mes.getMonth()]}</button></div>
  ${aj.length?`<details class="aj"><summary>Ajustes aplicados neste mês (${aj.length})</summary><ul class="list">${aj.map(a=>`<li><span>${esc(a.setor)}</span><span>${esc(a.txt)}${['he','dobra'].includes(a.tipo)?' <span class="tag t-bad">custo</span>':''}${a.aviso?` <span class="tag t-mut">comunicar até ${br(a.aviso)}</span>`:''} <button class="link" data-act="desfazer" data-id="${a.id}" data-edit>Desfazer</button></span></li>`).join('')}</ul><button class="link" data-act="desfazertudo" data-edit>Desfazer todos os ajustes do mês</button></details>`:''}
  <p class="regras">Regras das sugestões: escala 5×2 e rodízio de domingo mantidos, mínimos sem alteração, 11 horas entre jornadas (contando hora extra e remanejamento; quando o remanejamento quebra a regra, a escala só sinaliza para ajuste manual), no máximo 6 dias seguidos, troca de folga só na mesma semana e comunicada com 2 dias de antecedência, troca de turno de preferência pelo intermediário, sem empréstimo entre setores. Hora extra (até 1h30 por dia, na nova carga horária) só aparece quando nenhuma troca resolve. Trabalho no dia de folga nunca é sugerido. Células com contorno tracejado são ajustes aplicados.</p>`:'';
  return `<div class="head"><div><h1>Escala 5×2 ${perDe()}</h1><p>Gerada pelas regras de folga semanal, compensatória e rodízio de domingo (referência ${br(S.ref)}). ${UI.perfil==='editor'?'Clique num número vermelho da cobertura para ver como cobrir o turno, ou numa célula para lançar falta, atestado, férias ou troca.':''}</p></div>
  <div class="ctl"><label class="mut" for="fsetor" style="font-size:14px">Setor</label><select id="fsetor">${optSet(UI.setor,'Todos os setores')}</select>${perNav()}</div></div>
  <div class="legend">${['A','I','F'].map(t=>`<span><i class="c-${t}">${t}</i>${TURNO[t]}</span>`).join('')}<span><i class="c-FS">FS</i>Folga semanal</span><span><i class="c-FC">FC</i>Compensatória</span><span><i class="c-FD">FD</i>Domingo de folga</span><span><i class="c-FA">FA</i>Falta</span><span><i class="c-AT">AT</i>Atestado</span><span><i class="c-FE">FE</i>Férias</span><span><i class="c-I mv" style="box-shadow:inset -7px 7px 0 -3px var(--red)">A</i>Remanejado</span><span><i style="background:var(--red);color:#fff">25</i>Feriado</span><span><i class="c-A" style="background-image:linear-gradient(var(--red),var(--red));background-size:100% 4px;background-position:bottom;background-repeat:no-repeat">A</i>Descanso &lt; 11h</span></div>
  ${asst}
  ${ss.map(x=>grid(x,{keys:RA.keys,ult:RA.ult})).join('')||'<div class="empty">Cadastre setores para gerar a escala.</div>'}
  <div class="events"><section><h2>Remanejamentos automáticos (${evs.filter(e=>e.kind==='mv').length})</h2><ul class="list">${evs.filter(e=>e.kind==='mv').map(li).join('')||'<li>Nenhum neste mês.</li>'}</ul></section>
  <section><h2>Turnos descobertos (${evs.filter(e=>e.kind==='gap').length})</h2><ul class="list">${evs.filter(e=>e.kind==='gap').map(li).join('')||'<li>Todos os turnos cobertos.</li>'}</ul></section></div>
  ${savebar()}`;
};
function urg(e){
  if(e.dec==='nao')return {cls:'t-bad',txt:'Não será renovado',n:0};
  if(e.dias<0)return {cls:'t-bad',txt:`Vencido há ${-e.dias} ${e.dias===-1?'dia':'dias'}, sem decisão`,n:4};
  if(e.dias<=7)return {cls:'t-bad',txt:`Crítico: vence em ${e.dias} ${e.dias===1?'dia':'dias'}`,n:3};
  if(e.dias<=10)return {cls:'t-urg',txt:`Urgente: vence em ${e.dias} dias`,n:2};
  if(e.dias<=15)return {cls:'t-warn',txt:`Atenção: vence em ${e.dias} dias`,n:1};
  return {cls:'t-mut',txt:`Vence em ${e.dias} dias`,n:0};
}
function expItem(f,e){
  const s=setor(f.setorId),im=impactoExp(f),u=urg(e);
  return `<li><span>${br(e.venc)}</span><span><b>${esc(f.nome)}</b> · ${esc(s.nome)} · ${TURNO[f.tSem]} <span class="tag ${u.cls}">${u.txt}</span> <span class="mut" style="font-size:14px">prazo de ${e.etapa} dias</span><br>
  <span class="mut" style="font-size:14px">${e.etapa===30?'Decisão: renovar para 90 dias ou encerrar.':'Decisão: efetivar ou encerrar.'} ${im.extra>0?`Se sair, ${im.extra} ${im.extra>1?'turnos ficam':'turno fica'} abaixo do mínimo no setor nos 30 dias seguintes.`:'Se sair, a cobertura do setor não muda.'}</span>
  <div class="ctl">${e.dec==='pendente'?`<button class="btn sm" data-act="expdec" data-id="${f.id}" data-v="ok" data-edit>${e.etapa===30?'Renovar':'Efetivar'}</button><button class="btn sm ghost" data-act="expdec" data-id="${f.id}" data-v="nao" data-edit>Não renovar</button>`:`<button class="btn sm ghost" data-act="expdec" data-id="${f.id}" data-v="pendente" data-edit>Voltar para pendente</button>`}<button class="btn sm ghost" data-act="zapexp" data-id="${f.id}">Notificar por WhatsApp</button></div></span></li>`;
}
function pend(){const ant=new Set((SNAP?JSON.parse(SNAP).ajustes:[]).map(a=>a.id));return S.ajustes.filter(a=>!ant.has(a.id)).length}
function savebar(){const np=DIRTY?pend():0;return `<div class="savebar" data-edit><span class="${DIRTY?'dirty':''}">${DIRTY?`Não salvo: ${DIRTY} ${DIRTY>1?'passos':'passo'}${np?`, ${np} ${np>1?'ajustes':'ajuste'}`:''}`:'Escala salva, sem alterações pendentes'}</span><button class="btn ghost" data-act="voltar"${UNDO.length?'':' disabled'}>Voltar um passo</button><button class="btn ghost" data-act="descartar"${DIRTY?'':' disabled'}>Desfazer tudo</button><button class="btn red" data-act="salvar"${DIRTY?'':' disabled'}>Salvar</button></div>`}
function dlgSalvar(depois){
  const antigos=new Set((SNAP?JSON.parse(SNAP).ajustes:[]).map(a=>a.id)),novos=S.ajustes.filter(a=>!antigos.has(a.id)),sn=SNAP?JSON.parse(SNAP):{occ:{},func:[]},ks=new Set(novos.flatMap(a=>a.changes.map(c=>c.k))),man=[...new Set([...Object.keys(sn.occ),...Object.keys(S.occ)])].filter(k=>sn.occ[k]!==S.occ[k]&&!ks.has(k)).length+S.func.filter(f=>{const o=sn.func.find(x=>x.id===f.id);return o&&(o.fs!==f.fs||o.fc!==f.fc)}).length;
  const avis=novos.filter(a=>a.aviso).sort((a,b)=>a.aviso<b.aviso?-1:1);
  open(`<h2>Salvar alterações na escala?</h2><p class="sub">${DIRTY} ${DIRTY>1?'passos':'passo'} desde o último salvamento, com ${novos.length} ${novos.length===1?'ajuste':'ajustes'}. Depois de salvar, elas entram no histórico e passam a valer para todos os consultores.</p>
  ${novos.length?`<h4 style="margin:10px 0 4px">Ajustes</h4><ul class="list">${novos.map(a=>`<li><span>${esc(a.setor)}</span><span>${esc(a.txt)}${['he','dobra'].includes(a.tipo)?' <span class="tag t-bad">custo</span>':''}</span></li>`).join('')}</ul>`:''}
  ${man>0?`<p>${man} ${man>1?'outras mudanças':'outra mudança'} (lançamentos na célula, ajustes desfeitos ou folga fixa no cadastro).</p>`:''}
  ${avis.length?`<div class="alert warn"><b>Comunicar os colaboradores:</b> ${avis.map(a=>esc(a.txt.split(' ')[0])+' até '+br(a.aviso)).join(', ')}.</div>`:''}${acts('','Salvar alterações')}`);
  onOk=()=>{DIRTY=0;UNDO=[];SNAP=null;S.hist.unshift({t:stamp(),u:'Fábio',m:`Salvou ${novos.length} ajustes na escala de ${MES[UI.mes.getMonth()]}`});persist();if(depois)setTimeout(depois,0);return true};
}
function selo(){const v=versao();return v.st==='ok'?`Versão ${v.last.n} · finalizada em ${v.last.t}`:'Rascunho, não finalizada'}
function folhaSetor(s){
  const fs=ativos(s.id),days=perDays().map(d=>day(s,d)),L=loja(),last=days[days.length-1].d,ant=day(s,addD(days[0].d,-1));
  return `<div class="sheet pb"><h2>Escala de trabalho · ${esc(s.nome)}</h2><p class="mut" style="margin:4px 0 14px">Kostta ${esc(L.nome)} · ${br(days[0].d)} a ${br(last)} · ${selo()}</p>
  <div class="scroll"><table><thead><tr><th>Data</th><th>Dia</th>${fs.map(f=>`<th>${esc(f.nome)}</th>`).join('')}</tr></thead><tbody>
  ${days.map((r,i)=>`<tr class="${r.fe?'ferrow':r.sun?'sunrow':''}"><td class="nw">${br(r.d)}${r.fe?`<br><b style="color:var(--red)">${esc(r.fe.nome)}</b>`:''}</td><td>${DOW[r.d.getDay()]}</td>${fs.map(f=>{const c=r.cells[f.id];return WORK.has(c.code)?`<td>${c.hor.split('-').reduce((a,v,i,arr)=>i%2?a:a+`<span class="h">${v} às ${arr[i+1]||''}</span>`,'')}${c.moved?'<span class="h" style="color:var(--red);font-size:12px">remanejado</span>':''}${S.aj[f.id+'|'+r.k]?'<span class="h" style="color:var(--red);font-size:12px">ajustado</span>':''}${(m=>m<LIM.inter*60?`<span class="h" style="color:var(--red);font-size:12px;font-weight:700">descanso de ${fmtMin(m)} (mín. ${LIM.inter}h)</span>`:'')(descanso(((i?days[i-1]:ant).cells[f.id]||{}).hor,c.hor))}</td>`:`<td class="off">${LBL[c.code]}</td>`}).join('')}</tr>`).join('')}
  </tbody></table></div></div>`;
}
function folhaColab(f){
  const s=setor(f.setorId),ds=perDays(),lead=(ds[0].getDay()+6)%7,notas=[];let trab=0,fol=0,dom=0,fer=0;
  const cells=ds.map(d=>{const r=day(s,d),c=r.cells[f.id],w=WORK.has(c.code),aj=S.aj[f.id+'|'+r.k];
    if(w){trab++;if(d.getDay()===0)dom++}else fol++;if(r.fe)fer++;
    if(c.moved)notas.push(`${DOW[d.getDay()]} ${brs(d)}: remanejado ${NA[c.code]} (${c.motivo.split(', cobrindo')[1]?'cobrindo'+c.motivo.split(', cobrindo')[1]:'cobertura do turno'})`);
    if(w){const m=descanso((day(s,addD(d,-1)).cells[f.id]||{}).hor,c.hor);if(m<LIM.inter*60)notas.push(`${DOW[d.getDay()]} ${brs(d)}: descanso de ${fmtMin(m)} desde a jornada anterior, menor que ${LIM.inter}h. Ajustar.`)}
    if(aj)notas.push(`${DOW[d.getDay()]} ${brs(d)}: ajuste na escala. ${aj}`);if(c.he)notas.push(`${DOW[d.getDay()]} ${brs(d)}: hora extra de ${fmtMin(c.he.min)}.`);
    const hh=w?c.hor.split('-').reduce((a,v,i,arr)=>i%2?a:a+`<span class="hh">${v}–${arr[i+1]||''}</span>`,''):'';
    return `<div class="${w?'k-'+c.code:'o'}"><b>${d.getDate()}</b><span class="lb"><span class="full">${w?TURNO[c.code]:LBL[c.code]}</span><span class="cod">${c.code}</span></span>${hh}${r.fe?`<span class="fn">${esc(r.fe.nome)}</span>`:''}${c.moved||aj?'<span class="nt">alterado</span>':''}</div>`});
  return `<div class="sheet pb"><h2>${esc(f.nome)}</h2><p class="mut" style="margin:4px 0 0">Escala ${perDe().replace(/^de (\d)/,'de $1')} · ${esc(s.nome)} · Kostta ${esc(loja().nome)} · matrícula ${esc(f.mat)} · ${selo()}</p>
  <p style="margin:8px 0 0">${trab} dias de trabalho · ${fol} folgas · ${dom} ${dom===1?'domingo trabalhado':'domingos trabalhados'}${fer?` · ${fer} ${fer>1?'feriados':'feriado'}`:''}</p>
  <div class="cal">${['Seg','Ter','Qua','Qui','Sex','Sáb','Dom'].map(x=>`<div class="wd">${x}</div>`).join('')}${'<div></div>'.repeat(lead)}${cells.join('')}</div>
  ${notas.length?`<h3 style="margin-top:18px">Mudanças no mês</h3><ul style="margin:6px 0;padding-left:20px;font-size:14px">${notas.map(n=>`<li>${esc(n)}</li>`).join('')}</ul>`:''}
  <div class="sig"><span>Assinatura do colaborador</span><span>Data</span><span>Responsável RH</span></div></div>`;
}
V.entrega=()=>{
  const ss=setoresL();if(!ss.length)return '<div class="empty">Cadastre setores para entregar a escala.</div>';
  const s=setor(UI.setor)||ss[0],fs=ativos(s.id),v=versao(),modo=UI.modo;
  const f=fs.find(x=>x.id===UI.colab);
  const seg=[['loja','Loja inteira'],['setor','Por setor'],['colab','Por colaborador']].map(([m,l])=>`<button class="seg${modo===m?' on':''}" data-act="modo" data-v="${m}">${l}</button>`).join('');
  const banner=v.st==='ok'?`<p class="noprint"><span class="tag t-ok">${esc(v.txt)}</span></p>`:`<div class="alert noprint"><b>${v.st==='draft'?'Esta escala ainda não foi finalizada.':'A escala mudou depois da última versão.'}</b> As folhas abaixo saem como rascunho. <button class="link" data-act="finalizar" data-edit>Finalizar agora</button></div>`;
  const body=modo==='loja'?`<div class="sheet"><h2>Escala de trabalho · Kostta ${esc(loja().nome)}</h2><p class="mut" style="margin:4px 0 14px">${perTxt()} · ${selo()}</p>${ss.map(x=>grid(x,{ro:true})).join('')}</div>`
    :modo==='setor'?folhaSetor(s):(f?[f]:fs).map(folhaColab).join('');
  return `<div class="head noprint"><div><h1>Entregar a escala</h1><p>Três versões da mesma escala: a loja inteira para a gerência, a folha do setor para o mural e uma folha por colaborador para assinar.</p></div></div>
  <div class="ctl noprint" style="margin-bottom:14px"><div style="display:flex">${seg}</div>${modo!=='loja'?`<select id="fsetor" aria-label="Setor">${optSet(s.id)}</select>`:''}${modo==='colab'?`<select id="fcolab" aria-label="Colaborador"><option value="">Todos do setor, uma folha cada</option>${fs.map(x=>`<option value="${x.id}"${x.id===UI.colab?' selected':''}>${esc(x.nome)}</option>`).join('')}</select>`:''}</div>
  <div class="pimp noprint"><b>Período da impressão</b><span class="pform"><label>De<input type="date" id="pini" value="${key(perDays()[0])}"></label><label>Até<input type="date" id="pfim" value="${key(perDays().at(-1))}"></label><button class="btn ghost sm" data-act="peraplicar">Aplicar</button>${UI.per?'<button class="link" data-act="permes">Mês inteiro</button>':''}</span><span class="mut">${perTxt()}</span><button class="btn" data-act="print">Imprimir este período</button></div>
  ${banner}${body}`;
};
function dlgGap(sid,k,t){
  const s=setor(sid),d=parse(k),r=day(s,d),[n,m]=r.cov[t];
  const G={s,d,t,n,m,k};SUGS=sugestoes(G);const ULT=SUGS.length?[]:ultimas(G);const base0=SUGS.length;SUGS=SUGS.concat(ULT);
  const fora=ativos(s.id).filter(f=>(d.getDay()===0?f.tDom:f.tSem)===t&&!WORK.has(r.cells[f.id].code)).map(f=>`${f.nome} (${LBL[r.cells[f.id].code].toLowerCase()})`);
  open(`<h2>${esc(s.nome)}: ${TURNO[t].toLowerCase()} com ${n} de ${m}</h2><p class="sub">${DOWL[d.getDay()]}, ${br(d)}.${fora.length?' Fora do turno: '+esc(fora.join(', '))+'.':''}</p>
  ${d<TODAY?`<div class="alert">Este dia já passou. Registre o que aconteceu lançando falta, atestado ou troca na célula da pessoa.</div>`:''}
  ${SUGS.slice(0,base0).map((x,i)=>`<div class="sug"><p>${esc(x.txt)}</p><small>${x.tipo==='turno'?'Troca de turno pontual':`Troca de folga na mesma semana · comunicar até ${br(addD(new Date(Math.min(...x.ch.map(c=>+c[1]))),-LIM.aviso))}`} · descobertos nos dias afetados: ${x.ev.antes} para ${x.ev.depois}</small><button class="btn sm" data-act="apsug" data-i="${i}" data-edit>Aplicar</button></div>`).join('')}
  ${!base0&&d>=TODAY?`<div class="alert">Nenhuma troca cobre este turno dentro das regras.${ULT.length?' Última opção, com custo:':' Nem hora extra de até 1h30 resolve, e trabalho na folga não é opção: é falta de pessoas no quadro.'}</div>`:''}
  ${ULT.map((x,i)=>`<div class="sug"><p>${esc(x.txt)}</p><small><span class="tag t-bad">custo</span> ${x.tipo==='he'?'Hora extra':`Dobra · comunicar até ${br(addD(d,-LIM.aviso))}`}</small><button class="btn sm ghost" data-act="apsug" data-i="${base0+i}" data-edit>Aplicar</button></div>`).join('')}
  ${!base0?'<button class="btn ghost" data-act="quadro" data-edit style="margin-top:12px">Ver análise de quadro</button>':''}
  <div class="acts"><button class="btn ghost" data-act="close">Fechar</button></div>`);
}
function dlgQuadro(){
  const ss=(UI.setor?[setor(UI.setor)]:setoresL()).filter(s=>s&&gapsOf(s,monthDays(UI.mes)).length);FIX=[];
  const body=ss.map(s=>{const fx=folgaFixa(s),rf=reforco(s),i0=FIX.length;FIX.push(...fx);
    return `<section class="qd"><h3>${esc(s.nome)}: ${rf.antes} turnos descobertos</h3>
    <h4>Mudar uma folga fixa no cadastro</h4>${fx.length?fx.map((x,i)=>`<div class="sug"><p>${esc(x.txt)}</p><small>Descobertos no mês: ${x.antes} para ${x.depois}</small><button class="btn sm ghost" data-act="apfix" data-i="${i0+i}" data-edit>Aplicar</button></div>`).join(''):'<p class="mut">Nenhuma mudança de folga fixa reduz os descobertos sem quebrar as regras.</p>'}
    <h4>Reforço de quadro (simulação)</h4>${rf.passos.length?`<ol>${rf.passos.map((p,i)=>`<li><b>+${i+1} ${i?'pessoas':'pessoa'}:</b> ${esc(p.txt)}. Descobertos caem para ${p.g}.</li>`).join('')}</ol>`:'<p class="mut">Nem com reforço de até 3 pessoas o número cai.</p>'}</section>`}).join('')||'<p>Nenhum turno descoberto neste mês.</p>';
  open(`<h2>Folgas fixas e quadro</h2><p class="sub">${MES[UI.mes.getMonth()]} de ${UI.mes.getFullYear()}. A mudança de folga fixa altera o cadastro e vale para os próximos meses; o reforço é só simulação, para embasar a decisão de RH e Diretoria.</p>${body}<div class="acts"><button class="btn ghost" data-act="close">Fechar</button></div>`);
}
function dlgFinal(){
  const ss=setoresL(),gaps=ss.flatMap(s=>gapsOf(s,monthDays(UI.mes))),v=versao(),aj=S.ajustes.filter(a=>a.lojaId===S.loja&&a.mes===mkey(UI.mes)).length;
  if(v.st==='ok'){toast(v.txt+'. Nada mudou desde então.');location.hash='entrega';return}
  open(`<h2>Finalizar escala de ${MES[UI.mes.getMonth()]}</h2><p class="sub">Kostta ${esc(loja().nome)} · versão ${v.n} · ${aj} ${aj===1?'ajuste aplicado':'ajustes aplicados'}</p>
  ${gaps.length?`<div class="alert"><b>${gaps.length} turnos continuam descobertos.</b> Eles saem destacados na versão e no relatório de remanejamentos, como base para a decisão sobre o quadro.</div>`:'<p>Todos os turnos estão cobertos.</p>'}
  <p>A versão fica guardada no histórico e vai para a aba Entrega: loja inteira, por setor e por colaborador. Qualquer mudança depois gera uma nova versão.</p>${acts('','Finalizar')}`);
  onOk=()=>{S.versoes.push({id:uid(),lojaId:S.loja,mes:mkey(UI.mes),n:v.n,t:stamp(),sig:sig(),gaps:gaps.length});log(`Finalizou a escala de ${MES[UI.mes.getMonth()]} de ${loja().nome} (versão ${v.n})`);setTimeout(()=>{location.hash='entrega'},0);return true};
}
let SUGS=[],FIX=[];
const ETAPAS=['Triagem','Entrevista RH','Entrevista gestor','Aprovado','Admitido','Reprovado'];
V.candidatos=()=>{
  const cs=S.cand.filter(c=>c.lojaId===S.loja),ss=setoresL();
  const vagas=ss.map(s=>({s,n:s.quadro-ativos(s.id).length+expLista().filter(([f,e])=>f.setorId===s.id&&e.dec==='nao').length})).filter(v=>v.n>0);
  const card=c=>{const ul=c.ent.at(-1);return `<button class="cc" data-act="cand" data-id="${c.id}"><b>${esc(c.nome)}</b><small>${esc(setor(c.setorId)?.nome||'')} · ${TURNO[c.turno]}${c.dom?' · domingos':''}</small><small>${ul?`${ul.tipo}: ${br(ul.data)}${ul.nota?` · nota ${ul.nota}`:''} · ${esc(ul.res)}`:'Sem entrevistas ainda'}</small></button>`};
  return `<div class="head"><div><h1>Candidatos de ${esc(loja().nome)}</h1><p>Do currículo à admissão: cada entrevista fica no histórico, e ao admitir os dados viram o cadastro do colaborador, já em período de experiência.</p></div><div class="ctl"><button class="btn" data-act="cand" data-edit>Novo candidato</button></div></div>
  <p style="margin:0 0 18px">${vagas.length?'<b>Vagas abertas:</b> '+vagas.map(v=>`${esc(v.s.nome)} ${v.n}`).join(' · ')+' <span class="mut">(quadro previsto menos cadastrados, mais experiências não renovadas)</span>':'<span class="mut">Nenhuma vaga aberta pelo quadro desta loja.</span>'}</p>
  <div class="kan">${ETAPAS.slice(0,5).map(e=>{const xs=cs.filter(c=>c.etapa===e);return `<div class="col"><h3><span>${e}</span><span class="mut">${xs.length}</span></h3>${xs.map(card).join('')||'<p class="mut" style="font-size:14px">Ninguém nesta etapa.</p>'}</div>`}).join('')}</div>
  ${(()=>{const xs=cs.filter(c=>c.etapa==='Reprovado');return xs.length?`<details style="margin-top:18px"><summary style="cursor:pointer;font-weight:700;min-height:36px">Reprovados (${xs.length})</summary><div class="cards" style="margin-top:10px">${xs.map(card).join('')}</div></details>`:''})()}`;
};
function dlgCand(id){
  const c=S.cand.find(x=>x.id===id)||{nome:'',tel:'',lojaId:S.loja,setorId:setoresL()[0]?.id,turno:'A',etapa:'Triagem',origem:'Site de vagas',dom:true,obs:'',ent:[],criado:TK};
  const f=c.funcId&&S.func.find(x=>x.id===c.funcId);
  open(`<h2>${id?esc(c.nome):'Novo candidato'}</h2><p class="sub">${id?`Cadastrado em ${br(c.criado)} · etapa ${esc(c.etapa)}`:esc(loja().nome)}</p><div class="fg">
  <label class="full">Nome<input type="text" id="nome" value="${esc(c.nome)}"></label>
  <label>Telefone<input type="text" id="tel" inputmode="tel" value="${esc(c.tel)}"></label><label>Origem${sel('ori',['Site de vagas','Indicação','Currículo na loja','Redes sociais','Outro'].map(x=>[x,x]),c.origem)}</label>
  <label>Vaga: setor${sel('set',setoresL().map(s=>[s.id,s.nome]),c.setorId)}</label><label>Turno pretendido${sel('tur',turnos,c.turno)}</label>
  <label>Etapa${sel('eta',ETAPAS.map(x=>[x,x]),c.etapa)}</label><label class="chk"><input type="checkbox" id="dom"${c.dom?' checked':''}>Disponível aos domingos</label>
  <label class="full">Observações<input type="text" id="obs" value="${esc(c.obs)}"></label></div>
  ${id?`<h3 style="margin-top:20px">Entrevistas</h3><ul class="ents">${c.ent.map(x=>`<li><b>${br(x.data)} · ${esc(x.tipo)}</b> · ${esc(x.quem)}${x.nota?` · nota ${x.nota} de 5`:''} · ${esc(x.res)}<small>${esc(x.parecer)}</small></li>`).join('')||'<li class="mut">Nenhuma entrevista registrada.</li>'}</ul>
  <fieldset style="margin-top:12px" data-edit><legend>Registrar entrevista</legend><div class="fg"><label>Data<input type="date" id="ed" value="${TK}"></label><label>Tipo${sel('et',[['Entrevista RH','Entrevista RH'],['Entrevista gestor','Entrevista gestor'],['Teste prático','Teste prático']],'Entrevista RH')}</label>
  <label>Entrevistador<input type="text" id="eq" value="Fábio"></label><label>Nota${sel('en',[[0,'Sem nota'],[1,'1'],[2,'2'],[3,'3'],[4,'4'],[5,'5']],0)}</label>
  <label>Resultado${sel('er',['Segue para o gestor','Aprovado','Reprovado','Agendada','Banco de talentos'].map(x=>[x,x]),'Segue para o gestor')}</label><label class="full">Parecer<input type="text" id="ep"></label></div><button class="btn sm ghost" data-act="addent" data-id="${c.id}" style="margin-top:10px">Adicionar ao histórico</button></fieldset>`:''}
  ${f?`<p class="mut" style="margin-top:14px">Admitido como funcionário: ${esc(f.nome)}.</p>`:''}
  ${acts(id&&c.etapa==='Aprovado'&&!f?`<button class="btn red left" data-act="admitir" data-id="${c.id}" data-edit>Admitir</button>`:'')}`);
  onOk=()=>{const o={nome:val('nome').toUpperCase(),tel:val('tel'),origem:val('ori'),setorId:val('set'),turno:val('tur'),etapa:val('eta'),dom:dlg.querySelector('#dom').checked,obs:val('obs')};
    if(!o.nome)return 'Informe o nome.';if(id)Object.assign(c,o);else S.cand.push({...c,...o,id:uid(),lojaId:S.loja});log(`${id?'Atualizou':'Cadastrou'} o candidato ${o.nome}`);return true};
}
function zapLink(txt){return 'https://wa.me/?text='+encodeURIComponent(txt)}
function dlgZap(titulo,txt,lojaId){
  const L=S.lojas.find(l=>l.id===lojaId)||loja(),dst=[S.contatos.dir.nome,L.ger.nome];
  open(`<h2>${esc(titulo)}</h2><p class="sub">Revise a mensagem, abra o WhatsApp, escolha o destino e envie.</p>
  <textarea id="ztxt" aria-label="Mensagem">${esc(txt)}</textarea>
  <p style="margin:12px 0 0;font-size:15px"><b>Enviar para:</b> ${dst.map(esc).join(' e ')}</p>
  <div class="zaps"><a class="btn red" id="zbtn" href="${zapLink(txt)}" target="_blank" rel="noopener" data-act="zapopen">Abrir o WhatsApp</a><button class="btn ghost" data-act="zapcopy">Copiar mensagem</button></div>
  <ol class="mut" style="font-size:14px;margin:12px 0 0;padding-left:20px"><li>Abrir o WhatsApp com a mensagem pronta.</li><li>Escolher a conversa da Diretoria ou da gerência.</li><li>Enviar. Repita para o segundo destino.</li></ol>
  <div class="acts"><button class="btn ghost" data-act="close">Fechar</button></div>`);
}
function dlgContDir(){
  open(`<h2>Destinos das notificações</h2><p class="sub">Nome da conversa ou grupo da Diretoria no WhatsApp. A gerência é cadastrada em cada loja.</p><div class="fg"><label class="full">Diretoria<input type="text" id="nome" value="${esc(S.contatos.dir.nome)}"></label></div>${acts()}`);
  onOk=()=>{S.contatos.dir={nome:val('nome')||'Diretoria'};log('Atualizou o destino da Diretoria');return true};
}

function limparLoja(lid,tudo){
  const fids=new Set(S.func.filter(f=>f.lojaId===lid).map(f=>f.id));
  S.func=S.func.filter(f=>!fids.has(f.id));
  Object.keys(S.occ).forEach(k=>{if(fids.has(k.split('|')[0]))delete S.occ[k]});
  [S.he,S.aj].forEach(o=>Object.keys(o).forEach(k=>{if(fids.has(k.split('|')[0]))delete o[k]}));
  S.ajustes=S.ajustes.filter(x=>x.lojaId!==lid);S.versoes=S.versoes.filter(x=>x.lojaId!==lid);
  S.cand=S.cand.filter(c=>c.lojaId!==lid);
  if(tudo){S.org=S.org.filter(x=>x.lojaId!==lid);S.setores=S.setores.filter(x=>x.lojaId!==lid);S.horarios=S.horarios.filter(x=>x.lojaId!==lid);S.lojas=S.lojas.filter(x=>x.id!==lid);S.fer=S.fer.filter(f=>f.lojas!==lid)}
}
let DL=null;try{window.claude&&window.claude.use&&window.claude.use('downloads').then(d=>{DL=d},()=>{})}catch(e){}
function baixar(nome,txt){const u=URL.createObjectURL(new Blob([txt],{type:'application/json'}));const x=document.createElement('a');x.href=u;x.download=nome;document.body.appendChild(x);x.click();x.remove();setTimeout(()=>URL.revokeObjectURL(u),1000);toast('Cópia baixada. Use "Carregar cópia" para voltar a ela.')}
function novoInicio(){UNDO=[];SNAP=null;DIRTY=0;UI.setor='';UI.fsetor='';UI.colab='';UI.busca=''}
function dlgDados(){
  const ls=S.lojas,nf=S.func.length;
  open(`<h2>Zerar ou restaurar dados</h2><p class="sub">Para testar lojas e quadros diferentes. Os dados do protótipo ficam só neste navegador; baixe uma cópia antes se quiser voltar a este ponto.</p>
  <div class="dados">
  <section><h3>Cópia dos dados</h3><p>${ls.length} ${ls.length===1?'loja':'lojas'}, ${S.setores.length} setores, ${nf} funcionários.</p><div class="ctl"><button class="btn ghost sm" data-act="exportar">Baixar cópia</button><label class="btn ghost sm" style="cursor:pointer">Carregar cópia<input type="file" id="impfile" accept=".json,application/json" hidden></label></div></section>
  ${ls.length?`<section><h3>Limpar uma loja</h3><div class="fg"><label class="full">Loja${sel('dl',ls.map(l=>[l.id,l.nome]),S.loja)}</label></div><div class="ctl"><button class="btn ghost sm" data-act="dzfunc">Tirar os funcionários</button><button class="btn ghost sm" data-act="dzloja">Excluir a loja</button></div><p class="mut">Tirar os funcionários mantém setores, horários e mínimos, para cadastrar outro quadro. Excluir a loja apaga tudo dela.</p></section>`:''}
  <section class="perigo"><h3>Zerar tudo</h3><p>Apaga lojas, setores, funcionários, escalas, ajustes, versões, candidatos e histórico.</p><label class="chk"><input type="checkbox" id="kfer" checked> Manter os feriados cadastrados</label><div class="ctl"><button class="btn red sm" data-act="zerar">Zerar tudo</button></div></section>
  <section><h3>Dados de exemplo</h3><p>Volta para as Lojas 01, 03 e 07 com os dados da planilha.</p><div class="ctl"><button class="btn ghost sm" data-act="reset">Restaurar exemplo</button></div></section>
  </div><p class="err" id="err"></p><div class="acts"><button class="btn ghost" data-act="close">Fechar</button></div>`);
}
function confirma(b,txt){if(b.dataset.ok)return true;b.dataset.ok='1';b.dataset.lab=b.textContent;b.textContent=txt;b.classList.add('red');setTimeout(()=>{if(b.isConnected){delete b.dataset.ok;b.textContent=b.dataset.lab;if(b.dataset.act!=='zerar')b.classList.remove('red')}},5000);return false}
const CAT={folga:'Folga regular',aus:'Falta, atestado ou férias',quadro:'Turno menor que o mínimo'};
let resumo='';
V.relatorio=()=>{
  const st=monthStats(UI.mes,perDays()),ss=setoresL(),mv=st.ev.filter(e=>e.kind==='mv'),gp=st.ev.filter(e=>e.kind==='gap');
  const mes=perTxt();
  const linhas=ss.map(s=>{const m=mv.filter(e=>e.s===s),g=gp.filter(e=>e.s===s);const gt={};g.forEach(e=>gt[e.t]=(gt[e.t]||0)+1);
    const leitura=g.length?`${Object.entries(gt).map(([t,n])=>`${TURNO[t]} abaixo do mínimo em ${n} ${n>1?'dias':'dia'}`).join('; ')}. Indica falta de pessoas no quadro do setor.`:m.length?'Coberto com remanejamentos.':'Sem remanejamentos.';
    return {s,m,g,leitura,folga:m.filter(e=>e.cat==='folga').length,aus:m.filter(e=>e.cat==='aus').length,quadro:m.filter(e=>e.cat==='quadro').length}});
  const pess={};mv.forEach(e=>{const p=pess[e.f.id]||(pess[e.f.id]={f:e.f,s:e.s,A:0,F:0,folga:0,aus:0});p[e.t]++;p[e.cat==='aus'?'aus':'folga']++});
  const pl=Object.values(pess).sort((a,b)=>(b.A+b.F)-(a.A+a.F));
  resumo=`Kostta ${loja().nome}: remanejamentos e cobertura, ${mes}\n\n`+linhas.map(l=>`${l.s.nome}: ${l.m.length} remanejamentos (${l.folga} por folga regular, ${l.aus} por falta/atestado/férias${l.quadro?`, ${l.quadro} por turno menor que o mínimo`:''}). ${l.leitura}`).join('\n')+`\n\nColaboradores mais remanejados: `+pl.slice(0,5).map(p=>`${p.f.nome} (${p.A+p.F})`).join(', ')+'.';
  return `<div class="head"><div><h1>Remanejamentos e cobertura ${perDe()}</h1><p>Para embasar as decisões de RH e Diretoria sobre o quadro: quantas vezes cada setor precisou mover intermediários, por qual motivo, e onde nem assim o mínimo foi atingido.</p></div>
  <div class="ctl">${perNav()}<button class="btn ghost" data-act="copiar">Copiar resumo</button><button class="btn" data-act="zaprel">Enviar por WhatsApp</button></div></div>
  <div class="kpis"><div class="kpi"><b>${mv.length}</b><span>Remanejamentos</span></div><div class="kpi"><b>${mv.filter(e=>e.cat==='folga').length}</b><span>Por folga regular</span></div><div class="kpi"><b>${mv.filter(e=>e.cat==='aus').length}</b><span>Por falta, atestado ou férias</span></div><div class="kpi${gp.length?' bad':''}"><b>${gp.length}</b><span>Turnos descobertos</span></div><div class="kpi"><b>${S.ajustes.filter(a=>a.lojaId===S.loja&&perMeses().includes(a.mes)&&['he','dobra'].includes(a.tipo)).length}</b><span>Horas extras</span></div></div>
  ${(()=>{const ds=perDays(),q=ss.flatMap(s=>quebras(s,ds.map(d=>day(s,d)),day(s,addD(ds[0],-1))).map(x=>({...x,s})));return q.length?`<div class="alert"><b>Descanso menor que ${LIM.inter}h entre jornadas (${q.length}):</b> ${q.slice(0,8).map(x=>`${esc(x.f.nome)} (${esc(x.s.nome)}) em ${brs(x.d)}, ${fmtMin(x.m)}`).join('; ')}${q.length>8?` e mais ${q.length-8}`:''}. Ajuste na Escala do mês com um horário especial no dia.</div>`:''})()}
  <h2>Por setor</h2><div class="scroll" style="margin:10px 0 32px"><table class="stack"><thead><tr><th>Setor</th><th class="num">Quadro</th><th class="num">Remanejamentos</th><th class="num">Por folga</th><th class="num">Por ausência</th><th class="num">Turnos descobertos</th><th>Leitura</th></tr></thead><tbody>
  ${linhas.map(l=>`<tr><td data-l="Setor"><b>${esc(l.s.nome)}</b></td><td class="num" data-l="Quadro">${ativos(l.s.id).length}/${l.s.quadro}</td><td class="num" data-l="Remanejamentos">${l.m.length}</td><td class="num" data-l="Por folga">${l.folga}</td><td class="num" data-l="Por ausência">${l.aus}</td><td class="num" data-l="Turnos descobertos">${l.g.length?`<span class="tag t-bad">${l.g.length}</span>`:'0'}</td><td data-l="Leitura"${l.g.length?' style="color:var(--red);font-weight:600"':''}>${esc(l.leitura)}</td></tr>`).join('')}
  </tbody></table></div>
  <div class="events"><section><h2>Colaboradores remanejados</h2><div class="scroll" style="margin-top:10px"><table class="stack"><thead><tr><th>Colaborador</th><th>Setor</th><th class="num">Para abertura</th><th class="num">Para fechamento</th><th class="num">Total</th></tr></thead><tbody>
  ${pl.map(p=>`<tr><td data-l="Colaborador"><b>${esc(p.f.nome)}</b></td><td data-l="Setor">${esc(p.s.nome)}</td><td class="num" data-l="Para abertura">${p.A}</td><td class="num" data-l="Para fechamento">${p.F}</td><td class="num" data-l="Total"><b>${p.A+p.F}</b></td></tr>`).join('')||'<tr><td colspan="5" class="mut">Ninguém remanejado neste período.</td></tr>'}</tbody></table></div></section>
  <section><h2>Dia a dia</h2><ul class="list">${st.ev.sort((a,b)=>a.d-b.d).map(e=>`<li><span>${DOW[e.d.getDay()]} ${brs(e.d)}</span><span><b>${esc(e.s.nome)}</b> · ${esc(e.txt)} <span class="tag ${e.kind==='gap'?'t-bad':'t-mut'}">${e.kind==='gap'?'Descoberto':CAT[e.cat]}</span></span></li>`).join('')||'<li>Nada neste período.</li>'}</ul></section></div>`;
};
V.funcionarios=()=>{
  const q=UI.busca.toLowerCase();
  const fs=S.func.filter(f=>f.lojaId===S.loja&&f.status==='ativo'&&(!UI.fsetor||f.setorId===UI.fsetor)&&(!q||f.nome.toLowerCase().includes(q)));
  return `<div class="head"><div><h1>Colaboradores de ${esc(loja().nome)}</h1><p>Cadastro com folgas, rodízio de domingo e turnos. A prioridade 1 ou 2 vale para intermediários: o 1 cobre a abertura e o 2 o fechamento.</p></div>
  <div class="ctl"><input type="text" id="busca" placeholder="Buscar por nome" value="${esc(UI.busca)}" aria-label="Buscar por nome"><select id="ffs" aria-label="Filtrar setor">${optSet(UI.fsetor,'Todos os setores')}</select><a class="btn ghost" href="#quarentena">Desligados</a><button class="btn" data-act="func" data-edit>Novo colaborador</button></div></div>
  <div class="scroll"><table class="stack"><thead><tr><th>Nome</th><th>Setor</th><th>Folga semanal</th><th>Compensatória</th><th>Rodízio</th><th>Turno semana</th><th>Turno domingo</th><th>Prioridade</th><th>Experiência</th><th></th></tr></thead><tbody>
  ${fs.map(f=>`<tr><td data-l="Nome"><b>${esc(f.nome)}</b><br><span class="mut nw" style="font-size:13px">mat. ${esc(f.mat)}</span></td><td data-l="Setor">${esc(setor(f.setorId)?.nome)}</td><td data-l="Folga semanal">${DOWL[f.fs]}</td><td data-l="Compensatória">${f.rod==='ND'||semDomF(f)?'<span class="mut">Não tem</span>':DOWL[f.fc]}</td><td data-l="Rodízio" class="nw">${f.rod==='ND'||semDomF(f)?'Sem domingo':ROD[f.rod].replace('Feminino','Fem.').replace('Masculino','Masc.')}</td><td data-l="Turno semana"><span class="tag t-${f.tSem}">${esc(turNome(HOR(f.hSem))||TURNO[f.tSem])}</span>${HOR(f.hSem)?`<br><span class="mut nw" style="font-size:13px">${esc(fmtH(HOR(f.hSem).sem))}</span>`:''}</td><td data-l="Turno domingo">${f.rod==='ND'||semDomF(f)?'<span class="mut">Não trabalha</span>':`<span class="tag t-${f.tDom}">${esc(turNome(HOR(f.hDom))||TURNO[f.tDom])}</span>${HOR(f.hDom)?`<br><span class="mut nw" style="font-size:13px">${esc(fmtH(HOR(f.hDom).dom||HOR(f.hDom).sem))}</span>`:''}`}</td><td data-l="Prioridade">${f.pri?'Interm. '+f.pri:'—'}</td><td data-l="Experiência">${(()=>{const e=expInfo(f);return e?(UI.perfil==='editor'?`<span class="tag ${urg(e).cls}">${e.dec==='nao'?'Sai em ':e.etapa+' dias em '}${br(e.venc)}</span>`:`<span class="mut">Em experiência</span>`):'<span class="mut">Efetivado</span>'})()}</td><td class="nw" data-l=""><button class="link" data-act="func" data-id="${f.id}" data-edit>Editar</button> &nbsp; <button class="link" data-act="desl" data-id="${f.id}" data-edit>Desligar</button></td></tr>`).join('')||'<tr><td colspan="10" class="mut">Nenhum funcionário encontrado.</td></tr>'}
  </tbody></table></div>
  ${(()=>{const xs=expLista();return xs.length&&UI.perfil==='editor'?`<section style="margin-top:32px"><h2>Período de experiência</h2><p class="mut" style="margin:4px 0 0">Prazo de 30 dias para renovar e 90 dias para efetivar. O aviso sobe de nível conforme o prazo chega: atenção com 15 dias, urgente com 10 e crítico com 7. Quem pode sair já entra na conta da escala do mês. Só o editor vê estes avisos.</p><ul class="list exp">${xs.map(([f,e])=>expItem(f,e)).join('')}</ul></section>`:''})()}`;
};
V.horarios=()=>{
  const hs=horL();
  return `<div class="head"><div><h1>Quadro de horários de ${esc(loja().nome)}</h1><p>Primeiro os turnos, depois os horários de cada um. Os setores e os colaboradores escolhem um horário deste quadro.</p></div></div>
  <section class="turnos"><div class="head" style="margin:0 0 8px"><h2>Turnos</h2><button class="btn ghost" data-act="tur" data-edit>Novo turno</button></div>
  <div class="tcards">${S.turnos.map(t=>{const n=S.horarios.filter(h=>h.turnoId===t.id&&h.lojaId===S.loja).length;return `<div class="tcard"><span class="tag t-${t.papel}">${esc(t.sigla)}</span><div><b>${esc(t.nome)}</b><small>${t.base?'Turno principal':'Conta como '+PAPEL[t.papel].toLowerCase()} · ${n} ${n===1?'horário':'horários'}</small></div><button class="link" data-act="tur" data-id="${t.id}" data-edit>Editar</button></div>`}).join('')}</div></section>
  <div class="head" style="margin:26px 0 8px"><h2>Horários</h2><button class="btn" data-act="hor" data-edit>Novo horário</button></div>
  <div class="scroll"><table class="stack"><thead><tr><th>Turno</th><th>Nome</th><th>Seg. a sáb.</th><th>Domingo</th><th>Setores</th><th class="num">Colaboradores</th><th></th></tr></thead><tbody>
  ${hs.map(h=>{const ss=setoresL().filter(x=>Object.values(x.hor||{}).includes(h.id)),nf=S.func.filter(f=>f.status==='ativo'&&(f.hSem===h.id||f.hDom===h.id)).length;
    return `<tr><td data-l="Turno"><span class="tag t-${h.turno}">${esc(turNome(h))}</span></td><td data-l="Nome"><b>${esc(h.nome)}</b></td><td data-l="Seg. a sáb." class="nw">${esc(fmtH(h.sem))}</td><td data-l="Domingo" class="nw">${h.semDom?'<span class="tag">Folga</span>':h.dom?esc(fmtH(h.dom)):'<span class="mut">Igual à semana</span>'}</td><td data-l="Setores">${ss.map(x=>esc(x.nome)).join(', ')||'<span class="mut">Nenhum</span>'}</td><td data-l="Colaboradores" class="num">${nf}</td><td data-l=""><button class="link" data-act="hor" data-id="${h.id}" data-edit>Editar</button></td></tr>`}).join('')||'<tr><td colspan="7" class="mut">Nenhum horário cadastrado nesta loja.</td></tr>'}
  </tbody></table></div>`;
};
function orgPadrao(lid){
  const add=(cargo,pai,resp,setorId)=>{const o={id:uid(),lojaId:lid,cargo,pai:pai||'',pessoa:'',setorId:setorId||'',resp};S.org.push(o);return o.id};
  const g=add('Gerente da loja','',['Resultado da loja e cumprimento da escala','Aprova trocas e remanejamentos','Recebe e imprime a escala finalizada']);
  const sg=add('Subgerente',g,['Substitui o gerente nas folgas','Acompanha a cobertura dos turnos','Comunica trocas com 2 dias de antecedência']);
  for(const st of S.setores.filter(x=>x.lojaId===lid)){const nm=st.nome[0]+st.nome.slice(1).toLowerCase();
    const e=add(st.nome==='CAIXA'?'Fiscal de caixa':'Encarregado de '+nm.toLowerCase(),sg,['Organiza o setor por turno','Avisa faltas e atestados ao RH no mesmo dia','Confere o mínimo de pessoas por turno'],st.id);
    add('Equipe de '+nm.toLowerCase(),e,['Cumprir a escala e os horários','Registrar o ponto'],st.id)}
}
V.organograma=()=>{
  const os=S.org.filter(o=>o.lojaId===S.loja),kids=id=>os.filter(o=>(o.pai||'')===id);
  const nf=o=>o.setorId&&o.cargo.startsWith('Equipe')?ativos(o.setorId).length:0;
  const node=o=>`<li><div class="onode${o.pai?'':' root'}"><b>${esc(o.cargo)}</b>${o.pessoa?`<span class="op">${esc(o.pessoa)}</span>`:'<span class="op mut">Sem titular</span>'}${o.setorId&&setor(o.setorId)?`<span class="tag t-mut">${esc(setor(o.setorId).nome)}${nf(o)?' · '+nf(o)+' pessoas':''}</span>`:''}${o.resp.length?`<ul class="oresp">${o.resp.map(r=>`<li>${esc(r)}</li>`).join('')}</ul>`:''}<button class="link" data-act="org" data-id="${o.id}" data-edit>Editar</button></div>${kids(o.id).length?`<ul>${kids(o.id).map(node).join('')}</ul>`:''}</li>`;
  return `<div class="head"><div><h1>Organograma de ${esc(loja().nome)}</h1><p>As funções da loja, quem responde a quem e as responsabilidades de cada uma.</p></div><div class="ctl"><button class="btn" data-act="org" data-edit>Nova função</button></div></div>
  ${os.length?`<div class="scroll"><ul class="otree">${kids('').map(node).join('')}</ul></div>`:`<div class="vazio"><h2>Nenhuma função cadastrada</h2><p>Comece pela estrutura padrão (gerente, subgerente, encarregado e equipe de cada setor) e ajuste depois.</p><button class="btn" data-act="orgpadrao" data-edit>Criar estrutura padrão</button></div>`}`;
};
function dlgOrg(id){
  const o=S.org.find(x=>x.id===id)||{cargo:'',pai:'',pessoa:'',setorId:'',resp:[]};
  const desc=new Set();const walk=x=>{desc.add(x);S.org.filter(y=>y.pai===x).forEach(y=>walk(y.id))};if(id)walk(id);
  const pais=S.org.filter(x=>x.lojaId===S.loja&&!desc.has(x.id));
  const pessoas=S.func.filter(f=>f.lojaId===S.loja&&f.status==='ativo').map(f=>f.nome);
  open(`<h2>${id?'Editar função':'Nova função'}</h2><p class="sub">${esc(loja().nome)}</p><div class="fg">
  <label class="full">Função<input type="text" id="cargo" value="${esc(o.cargo)}" placeholder="Ex.: Encarregado de padaria"></label>
  <label>Responde a${sel('pai',[['','Ninguém (topo)'],...pais.map(x=>[x.id,x.cargo])],o.pai)}</label><label>Setor${sel('ost',[['','Nenhum'],...setoresL().map(x=>[x.id,x.nome])],o.setorId)}</label>
  <label class="full">Titular<input type="text" id="pessoa" value="${esc(o.pessoa)}" list="lpess" placeholder="Nome de quem ocupa a função"><datalist id="lpess">${pessoas.map(n=>`<option value="${esc(n)}">`).join('')}</datalist></label>
  <label class="full">Responsabilidades (uma por linha)<textarea id="resp" rows="5">${esc(o.resp.join('\n'))}</textarea></label></div>${acts(id?'<button class="btn ghost left" data-act="delorg" data-edit>Excluir</button>':'')}`);
  onOk=()=>{const x={cargo:val('cargo'),pai:val('pai'),setorId:val('ost'),pessoa:val('pessoa'),resp:dlg.querySelector('#resp').value.split('\n').map(t=>t.trim()).filter(Boolean)};if(!x.cargo)return 'Informe a função.';
    if(id)Object.assign(o,x);else S.org.push({id:uid(),lojaId:S.loja,...x});log(`${id?'Editou':'Cadastrou'} a função ${x.cargo} no organograma`);return true};
  onOk.id=id;
}
V.setores=()=>{
  const ss=setoresL();
  return `<div class="head"><div><h1>Setores de ${esc(loja().nome)}</h1><p>Quadro de pessoas, turnos com o horário padrão (do quadro de horários), mínimo de pessoas por turno e o turno que tem preferência quando falta gente nos dois.</p></div><div class="ctl"><button class="btn" data-act="setor" data-edit>Novo setor</button></div></div>
  <div class="scroll"><table class="stack"><thead><tr><th>Setor</th><th class="num">Quadro</th><th class="num">Cadastrados</th><th>Conferência</th><th>Seg. a sáb.</th><th>Domingo</th><th>Mínimos A·I·F</th><th>Prioridade</th><th></th></tr></thead><tbody>
  ${ss.map(s=>{const n=ativos(s.id).length,df=n-s.quadro;return `<tr><td data-l="Setor"><b>${esc(s.nome)}</b></td><td class="num" data-l="Quadro">${s.quadro}</td><td class="num" data-l="Cadastrados">${n}</td><td data-l="Conferência"><span class="tag ${df?'t-bad':'t-ok'}">${df?(df>0?'+':'')+df:'OK'}</span></td>
  ${['sem','dom'].map(w=>`<td data-l="${w==='sem'?'Seg. a sáb.':'Domingo'}" style="font-size:14px">${TS(s).map(t=>s.h[t][w]?`<div class="nw"><span class="tag t-${t}">${t}</span> ${esc(fmtH(s.h[t][w]))}</div>`:'').join('')}</td>`).join('')}
  <td data-l="Mínimos A·I·F" class="nw" style="font-size:14px">Sem: ${s.min.sem.A}·${s.min.sem.I}·${s.min.sem.F}<br>Dom: ${s.min.dom.A}·${s.min.dom.I}·${s.min.dom.F}</td><td data-l="Prioridade">${TURNO[s.prio]}</td><td data-l=""><button class="link" data-act="setor" data-id="${s.id}" data-edit>Editar</button></td></tr>`}).join('')||'<tr><td colspan="9" class="mut">Nenhum setor cadastrado nesta loja.</td></tr>'}
  </tbody></table></div>`;
};
V.lojas=()=>`<div class="head"><div><h1>Lojas da rede</h1><p>Visão do quadro de cada loja: previsto e cadastrado por setor. Abra uma loja para ver o painel e a escala dela.</p></div><div class="ctl"><button class="btn ghost" data-act="contdir" data-edit>Destino da Diretoria</button><button class="btn ghost" data-act="dados" data-edit>Zerar ou restaurar dados</button><button class="btn" data-act="loja" data-edit>Nova loja</button></div></div>
  ${S.lojas.length?'':`<div class="vazio"><h2>Nenhuma loja cadastrada</h2><p>Comece pela primeira loja. Depois cadastre os setores e horários e os colaboradores.</p><div class="ctl"><button class="btn" data-act="loja" data-edit>Cadastrar a primeira loja</button><label class="btn ghost" style="cursor:pointer" data-edit>Carregar arquivo de dados<input type="file" id="impfile2" accept=".json,application/json" hidden></label></div></div>`}${UI.perfil==='gerente'?'<p class="mut" style="margin-top:-6px">Como gerente de loja, você vê só a sua loja (aqui, a Loja 03). RH e Diretoria veem todas.</p>':''}<div class="cards">${visLojas().map(l=>{const ss=S.setores.filter(s=>s.lojaId===l.id);const q=ss.reduce((a,s)=>a+s.quadro,0),c=ss.reduce((a,s)=>a+ativos(s.id).length,0);
  return `<article class="card${l.id===S.loja?' cur':''}"><h2>${esc(l.nome)}</h2><p>${esc(l.cidade)} · ${ss.length} setores · ${c} de ${q} no quadro<br>Notificações para: ${esc(l.ger.nome)}</p>${ss.map(s=>{const n=ativos(s.id).length;return `<div class="meter"><span>${esc(s.nome)}</span><div><i class="${n<s.quadro?'bad':''}" style="width:${s.quadro?Math.min(100,n/s.quadro*100):0}%"></i></div><span>${n}/${s.quadro}</span></div>`}).join('')||'<p>Sem setores ainda.</p>'}
  <div class="ctl" style="margin-top:12px"><button class="btn sm${l.id===S.loja?'':' ghost'}" data-act="abrir" data-id="${l.id}">Ver painel</button><button class="link" data-act="loja" data-id="${l.id}" data-edit>Editar</button></div></article>`}).join('')}</div>`;
function calMes(fs){
  const m=UI.mes,first=new Date(m.getFullYear(),m.getMonth(),1),n=new Date(m.getFullYear(),m.getMonth()+1,0).getDate(),off=(first.getDay()+6)%7;
  const ev={};const put=(k,h)=>{(ev[k]=ev[k]||[]).push(h)};
  fs.forEach(x=>put(x.data,`<span class="ev ${x.tipo==='Evento da loja'?'e-ev':x.fechada?'e-fc':'e-fe'}">${esc(x.nome)}</span>`));
  if(UI.perfil==='editor')expLista().forEach(([f,e])=>{if(e.dec==='pendente')put(key(e.venc),`<span class="ev e-ex">Experiência ${esc(f.nome)}</span>`)});
  let c='';for(let i=0;i<off;i++)c+='<div class="o"></div>';
  for(let d=1;d<=n;d++){const dt=new Date(m.getFullYear(),m.getMonth(),d),k=key(dt);c+=`<div class="${k===TK?'hj':''}${dt.getDay()===0?' dom':''}"><b>${d}</b>${(ev[k]||[]).join('')}</div>`}
  return `<div style="margin-top:8px">${mesNav()}</div>
  <div class="mcal">${['Seg','Ter','Qua','Qui','Sex','Sáb','Dom'].map(x=>`<div class="wd">${x}</div>`).join('')}${c}</div>
  <p class="leg"><span class="ev e-fc">Loja fechada</span> <span class="ev e-fe">Feriado com horário especial</span> <span class="ev e-ev">Evento da loja</span>${UI.perfil==='editor'?' <span class="ev e-ex">Vencimento de experiência</span>':''}</p>`;
}
const NIV=[['rh','Gerente de RH','Editor'],['dir','Diretoria','Leitura'],['ger','Gerente de loja','Leitura da sua loja'],['col','Colaborador','Próxima versão']];
const PERM=[
 ['Lojas que vê','Todas','Todas','Só a sua','Só a sua'],
 ['Painel e escala do mês','Vê e ajusta','Vê','Vê','Só a própria escala'],
 ['Cadastros: lojas, setores, colaboradores, calendário','Edita','Vê','Vê os da sua loja','Não'],
 ['Candidatos e entrevistas','Edita','Vê','Vê as vagas da sua loja','Não'],
 ['Remanejamento e relatórios','Gera e envia','Vê e recebe pelo WhatsApp','Vê e recebe pelo WhatsApp','Não'],
 ['Avisos de experiência (15, 10 e 7 dias)','Vê e decide','Não','Não','Não'],
 ['Finalizar e entregar a escala','Sim','Não','Recebe e imprime','Recebe a própria folha'],
 ['Perfis e níveis de acesso','Edita','Não','Não','Não'],
 ['No celular','Consulta','Consulta','Consulta na visita à loja','App próprio: escala e documentos']];
V.perfis=()=>{
  const us=S.usuarios;
  return `<div class="head"><div><h1>Perfis e níveis de acesso</h1><p>Quem entra no sistema e o que cada nível pode fazer. Na versão final o acesso é decidido no banco (Supabase), não só na tela.</p></div><div class="ctl"><button class="btn" data-act="usr" data-edit>Novo acesso</button></div></div>
  <div class="scroll"><table class="perm"><thead><tr><th>Permissão</th>${NIV.map(n=>`<th>${n[1]}<br><span class="mut" style="font-weight:500">${n[2]}</span></th>`).join('')}</tr></thead><tbody>
  ${PERM.map(r=>`<tr><th scope="row">${r[0]}</th>${r.slice(1).map((v,i)=>`<td class="${v==='Não'?'mut':i===0?'pk':''}">${v}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
  <p class="mut" style="font-size:14px;margin-top:8px">O nível Colaborador fica para as próximas versões: app no celular para consultar a própria escala, emitir documentos e receber avisos.</p>
  ${NV&&nuvem.pedidos(S.usuarios).length?`<h2 style="margin:28px 0 8px">Pedidos de acesso</h2><p class="mut" style="margin:0 0 8px">Pessoas que criaram conta e aguardam liberação. Clique em Liberar para escolher o nível e as lojas.</p><div class="scroll"><table class="stack"><thead><tr><th>Nome</th><th>E-mail</th><th>Pedido em</th><th></th></tr></thead><tbody>${nuvem.pedidos(S.usuarios).map(p=>`<tr><td data-l="Nome"><b>${esc(p.nome||'')}</b></td><td data-l="E-mail">${esc(p.email)}</td><td data-l="Pedido em">${p.criado_em?new Date(p.criado_em).toLocaleDateString('pt-BR'):''}</td><td class="nw" data-l=""><button class="link" data-act="liberar" data-email="${esc(p.email)}" data-nome="${esc(p.nome||'')}" data-edit>Liberar</button> &nbsp; <button class="link" data-act="recusar" data-email="${esc(p.email)}" data-edit>Recusar</button></td></tr>`).join('')}</tbody></table></div>`:''}
  <h2 style="margin:28px 0 8px">Acessos cadastrados</h2>
  <div class="scroll"><table class="stack"><thead><tr><th>Nome</th><th>E-mail</th><th>Nível</th><th>Lojas</th><th></th></tr></thead><tbody>
  ${us.map(u=>{const n=NIV.find(x=>x[0]===u.nivel)||NIV[0];return `<tr><td data-l="Nome"><b>${esc(u.nome)}</b></td><td data-l="E-mail">${esc(u.email)}</td><td data-l="Nível"><span class="tag ${u.nivel==='rh'?'t-br':'t-mut'}">${n[1]}</span></td><td data-l="Lojas">${u.lojas==='all'?'Todas':esc((S.lojas.find(l=>l.id===u.lojas)||{nome:'Loja excluída'}).nome)}</td><td data-l=""><button class="link" data-act="usr" data-id="${u.id}" data-edit>Editar</button></td></tr>`}).join('')||'<tr><td colspan="5" class="mut">Nenhum acesso cadastrado.</td></tr>'}
  </tbody></table></div>`;
};
function dlgUsr(id,pre){
  const u=S.usuarios.find(x=>x.id===id)||Object.assign({nome:'',email:'',nivel:'ger',lojas:S.loja},pre||{});
  open(`<h2>${id?'Editar acesso':'Novo acesso'}</h2><p class="sub">Gerente de RH e Diretoria veem todas as lojas. Gerente de loja vê só a loja escolhida.</p><div class="fg">
  <label class="full">Nome<input type="text" id="nome" value="${esc(u.nome)}"></label><label class="full">E-mail de login<input type="text" id="em" value="${esc(u.email)}" inputmode="email"></label>
  <label>Nível${sel('nv',NIV.slice(0,3).map(n=>[n[0],n[1]]),u.nivel)}</label><label>Loja (gerente)${sel('lj',S.lojas.map(l=>[l.id,l.nome]),u.lojas==='all'?S.loja:u.lojas)}</label></div>${acts(id?'<button class="btn ghost left" data-act="delusr" data-edit>Excluir</button>':'')}`);
  onOk=()=>{const nome=val('nome'),nivel=val('nv');if(!nome)return 'Informe o nome.';if(NV&&!/^\S+@\S+\.\S+$/.test(val('em')))return 'Informe um e-mail válido.';const o={nome,email:val('em'),nivel,lojas:nivel==='ger'?(dlg.querySelector('#lj')?val('lj'):''):'all'};
    if(id)Object.assign(u,o);else S.usuarios.push({id:uid(),...o});log(`${id?'Editou':'Cadastrou'} o acesso de ${nome}`);return true};
  onOk.id=id;
}
V.feriados=()=>{
  const fs=S.fer.filter(x=>x.lojas==='all'||x.lojas===S.loja).sort((a,b)=>a.data<b.data?-1:1);
  return `<div class="head"><div><h1>Calendário: feriados e eventos</h1><p>Cada data pode fechar a loja ou trazer um horário próprio por turno. Eventos (inventário, aniversário da loja, campanhas) ficam marcados para o planejamento. Loja fechada conta como folga para todos e não mexe na folga semanal nem na compensatória. Na escala, o dia fica marcado em vermelho e as pessoas recebem o horário especial.</p></div><div class="ctl"><button class="btn ghost" data-act="fernac" data-edit>Feriados nacionais de 2027</button><button class="btn" data-act="fer" data-edit>Nova data</button></div></div>
  ${calMes(fs)}<h2 style="margin:28px 0 8px">Todas as datas</h2>
  <div class="scroll"><table class="stack"><thead><tr><th>Data</th><th>Nome</th><th>Tipo</th><th>Vale para</th><th>Funcionamento</th><th>Horários especiais</th><th></th></tr></thead><tbody>
  ${fs.map(x=>`<tr><td data-l="Data" class="nw"><b>${br(x.data)}</b> <span class="mut">${DOW[parse(x.data).getDay()]}</span></td><td data-l="Nome">${esc(x.nome)}${x.obs?`<br><span class="mut" style="font-size:13px">${esc(x.obs)}</span>`:''}</td><td data-l="Tipo">${esc(x.tipo)}</td><td data-l="Vale para">${x.lojas==='all'?'Todas as lojas':esc(loja().nome)}</td><td data-l="Funcionamento"><span class="tag ${x.fechada?'t-bad':'t-mut'}">${x.fechada?'Loja fechada':x.tipo==='Evento da loja'?'Loja aberta':'Horário especial'}</span></td>
  <td data-l="Horários especiais" style="font-size:14px">${x.fechada?'':['A','I','F'].map(t=>x.hor[t]?`<div class="nw"><span class="tag t-${t}">${t}</span> ${esc(fmtH(x.hor[t]))}</div>`:'').join('')||'<span class="mut">Horário normal</span>'}</td><td data-l=""><button class="link" data-act="fer" data-id="${x.id}" data-edit>Editar</button></td></tr>`).join('')||'<tr><td colspan="7" class="mut">Nenhuma data cadastrada.</td></tr>'}
  </tbody></table></div>`;
};
V.quarentena=()=>{
  const fs=S.func.filter(f=>f.lojaId===S.loja&&f.status==='desligado');
  return `<div class="head"><div><h1>Desligados (quarentena)</h1><p>Colaboradores desligados saem da escala, mas o cadastro e o histórico continuam disponíveis para consulta. Ficam na quarentena sem prazo, de forma permanente.</p></div><div class="ctl"><a class="btn ghost" href="#funcionarios">Voltar para colaboradores</a></div></div>
  <div class="scroll"><table class="stack"><thead><tr><th>Nome</th><th>Setor</th><th>Admissão</th><th>Desligamento</th><th>Motivo</th><th>Desligado há</th><th></th></tr></thead><tbody>
  ${fs.map(f=>{const dd=Math.round((TODAY-parse(f.desl.data))/864e5);return `<tr><td data-l="Nome"><b>${esc(f.nome)}</b><br><span class="mut nw" style="font-size:13px">mat. ${esc(f.mat)}</span></td><td data-l="Setor">${esc(setor(f.setorId)?.nome)}</td><td data-l="Admissão" class="nw">${br(f.adm)}</td><td data-l="Desligamento" class="nw">${br(f.desl.data)}</td><td data-l="Motivo">${esc(f.desl.motivo)}</td><td data-l="Desligado há" class="nw">${dd} dias <span class="tag t-mut">Em quarentena</span></td><td data-l=""><button class="link" data-act="reat" data-id="${f.id}" data-edit>Reativar</button></td></tr>`}).join('')||'<tr><td colspan="7" class="mut">Nenhum desligado nesta loja.</td></tr>'}
  </tbody></table></div>`;
};

/* ---------- diálogos ---------- */
const ov=$('#ov'),dlg=$('#dlg');
const open=h=>{dlg.innerHTML=h;ov.classList.add('open');setTimeout(()=>{const x=dlg.querySelector('input,select');x&&x.focus()},30)};
const close=()=>ov.classList.remove('open');
const toast=m=>{const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(toast.h);toast.h=setTimeout(()=>t.classList.remove('on'),2600)};
const sel=(id,opts,v)=>`<select id="${id}">${opts.map(([k,l])=>`<option value="${k}"${String(k)===String(v)?' selected':''}>${esc(l)}</option>`).join('')}</select>`;
const days6=[1,2,3,4,5,6].map(i=>[i,DOWL[i]]),turnos=Object.entries(TURNO);
const val=id=>dlg.querySelector('#'+id).value.trim();
const SOBRE={nome:'App',ver:'0.33',data:'11/12/2026',base:'Protótipo v28',onde:'Na nuvem do RH Kostta (Supabase). Cada alteração é salva em segundos, e as versões anteriores ficam guardadas.'};
function dlgSobre(){open(`<div class="sobre"><img src="${$('.brand img').src}" alt=""><h2>Kostta RH</h2><p>Mercado Kostta</p><p class="ver">${SOBRE.nome==='App'?'Versão':'Protótipo'} ${SOBRE.ver} · ${SOBRE.data}</p></div><div class="acts"><button class="btn" data-act="close">Fechar</button></div>`)}
const acts=(extra='',lab='Salvar')=>`<p class="err" id="err"></p><div class="acts">${extra}<button class="btn ghost" data-act="close">Cancelar</button><button class="btn" data-act="ok">${lab}</button></div>`;
let onOk=null;

function dlgCell(fid,k){
  const f=S.func.find(x=>x.id===fid),s=setor(f.setorId),d=parse(k),b=base(f,d),cur=S.occ[fid+'|'+k]||'auto';
  if(ferOf(k)?.fechada){toast('Loja fechada neste feriado. Edite o feriado para abrir.');return}
  const seg=addD(d,-((d.getDay()+6)%7)),sem=[0,1,2,3,4,5,6].map(i=>addD(seg,i));
  const orig=c=>sem.find(x=>key(x)!==k&&x.getDay()!==0&&(S.occ[fid+'|'+key(x)]||base(f,x))===c);
  const oFS=orig('FS'),oFC=orig('FC');
  open(`<h2>${esc(f.nome)}</h2><p class="sub">${DOWL[d.getDay()]}, ${br(d)} · ${esc(s.nome)}. Pela regra: <b>${LBL[b]}</b>${WORK.has(b)?' ('+esc(fmtH(hora(s,b,d,ferOf(k))))+')':''}.</p>
  <div class="opts">${[['auto','Seguir a regra'],['FA','Falta'],['AT','Atestado'],['FE','Férias'],['A','Trocar para Abertura'],['I','Trocar para Intermediário'],['F','Trocar para Fechamento'],['FS','Folga semanal neste dia'],['FC','Folga compensatória neste dia']].filter(([v])=>!'AIF'.includes(v)||TS(s).includes(v)).filter(([v])=>d.getDay()!==0||!['FS','FC'].includes(v)).map(([v,l])=>`<label><input type="radio" name="oc" value="${v}"${v===cur?' checked':''}>${l}</label>`).join('')}</div>
  ${d.getDay()!==0?`<label class="chk mvf" style="margin-top:12px"><input type="checkbox" id="mvf" checked> <span>Ao mover uma folga, trabalhar no dia original dela nesta semana${oFS?` (folga semanal: ${DOW[oFS.getDay()]} ${brs(oFS)})`:''}${oFC?` (compensatória: ${DOW[oFC.getDay()]} ${brs(oFC)})`:''}</span></label>`:''}
  <label style="display:block;margin-top:14px"><b>Horário especial neste dia</b>${(()=>{const hs=horL().filter(h=>TS(s).includes(h.turno)&&!(d.getDay()===0&&h.semDom));const hv0=(S.hdia||{})[fid+'|'+k]||'',cv=typeof hv0==='object'?'__dig':hv0,cell=day(s,d).cells[fid]||{},hp=(typeof hv0==='object'?hv0.h:cell.hor||'').split('-'),tu=typeof hv0==='object'?hv0.turno:(WORK.has(cell.code)?cell.code:TS(s)[0]);return `<select id="hesp" style="width:100%;max-width:100%;box-sizing:border-box"><option value="">Horário normal</option><option value="__dig"${cv==='__dig'?' selected':''}>Digitar o horário só para este dia</option>${hs.map(h=>`<option value="${h.id}"${h.id===cv?' selected':''}>${esc(turNome(h)+' · '+h.nome+' ('+fmtH(d.getDay()===0&&h.dom?h.dom:h.sem)+')')}</option>`).join('')}</select><div id="hdig" style="display:${cv==='__dig'?'grid':'none'};grid-template-columns:repeat(6,minmax(0,1fr));gap:8px;margin-top:8px;font-weight:400;font-size:13px"><label>Turno<select id="htu" style="width:100%;box-sizing:border-box;height:48px;padding:0 8px;font:inherit;font-size:15px">${TS(s).map(t=>`<option value="${t}"${t===tu?' selected':''}>${TURNO[t]}</option>`).join('')}</select></label><label>Entrada<input type="time" id="h1" style="width:100%;box-sizing:border-box;height:48px;padding:0 8px;font:inherit;font-size:15px" value="${hp[0]||''}"></label><label>Saída p/ intervalo<input type="time" id="h2" style="width:100%;box-sizing:border-box;height:48px;padding:0 8px;font:inherit;font-size:15px" value="${hp.length>2?hp[1]:''}"></label><label>Volta<input type="time" id="h3" style="width:100%;box-sizing:border-box;height:48px;padding:0 8px;font:inherit;font-size:15px" value="${hp.length>2?hp[2]:''}"></label><label>Sigla<input type="text" id="hsg" maxlength="4" value="${esc(typeof hv0==='object'&&hv0.sigla||'ESP')}" style="width:100%;box-sizing:border-box;height:48px;padding:0 8px;font:inherit;font-size:15px;text-transform:uppercase"></label><label>Saída<input type="time" id="h4" style="width:100%;box-sizing:border-box;height:48px;padding:0 8px;font:inherit;font-size:15px" value="${hp[hp.length-1]||''}"></label></div>`})()}</label>
  ${(()=>{const pv=(day(s,addD(d,-1)).cells[fid]||{}).hor,nx=(day(s,addD(d,1)).cells[fid]||{}).hor,t=[];if(pv){const m=hm(pv.split('-').pop())+LIM.inter*60-1440;if(m>0)t.push(`entrar a partir de ${pad(Math.floor(m/60))}:${pad(m%60)} (saiu às ${pv.split('-').pop()} no dia anterior)`)}if(nx){const m=hm(nx.split('-')[0])-LIM.inter*60+1440;if(m<1440)t.push(`sair até ${pad(Math.floor(m/60))}:${pad(m%60)} (entra às ${nx.split('-')[0]} no dia seguinte)`)}return t.length?`<p class="mut" style="font-size:13px;margin:6px 0 0">Para ter ${LIM.inter}h de descanso: ${t.join(' e ')}. Escolha "Digitar o horário só para este dia" para lançar sem cadastro.</p>`:''})()}
  <p class="mut" style="font-size:13px;margin:8px 0 0">Troca de folga só dentro da mesma semana e comunicada ao colaborador com 2 dias de antecedência.</p>${acts()}`);
  dlg.querySelector('#hesp').onchange=e=>{dlg.querySelector('#hdig').style.display=e.target.value==='__dig'?'grid':'none'};
  onOk=()=>{const v=dlg.querySelector('input[name=oc]:checked').value;
    let hv=dlg.querySelector('#hesp').value;S.hdia=S.hdia||{};
    if(hv==='__dig'){const q=i=>dlg.querySelector('#h'+i).value,t4=[q(1),q(2),q(3),q(4)];if(!t4[0]||!t4[3])return 'Informe pelo menos a entrada e a saída do horário do dia.';if(!!t4[1]!==!!t4[2])return 'Informe a saída e a volta do intervalo, ou deixe as duas em branco.';const sg=dlg.querySelector('#hsg').value.trim().toUpperCase();if(!sg)return 'Informe uma sigla para o horário do dia (ex.: ESP).';hv={turno:dlg.querySelector('#htu').value,h:t4.filter(Boolean).join('-'),sigla:sg}}
    antes();
    if(hv)S.hdia[fid+'|'+k]=hv;else delete S.hdia[fid+'|'+k];
    if(v==='auto')delete S.occ[fid+'|'+k];else S.occ[fid+'|'+k]=v;
    let extra='';const o=v==='FS'?oFS:v==='FC'?oFC:null;
    if(o&&dlg.querySelector('#mvf')?.checked){const ko=fid+'|'+key(o);S.occ[ko]=f.tSem;extra=` e passou a trabalhar em ${br(o)} (${TURNO[f.tSem].toLowerCase()})`}
    if(hv)log(`Horário especial para ${f.nome} em ${br(d)}: ${typeof hv==='object'?fmtH(hv.h):HOR(hv).nome}`);
    log(v==='auto'?`Voltou ${f.nome} à regra em ${br(d)}`:['FS','FC'].includes(v)?`Moveu a ${LBL[v].toLowerCase()} de ${f.nome} para ${br(d)}${extra}`:`Lançou ${LBL[v].toLowerCase()} para ${f.nome} em ${br(d)}`);
    {const st=setor(f.setorId),rs=[-1,0,1,2].map(i=>day(st,addD(d,i))),q=quebras(st,rs.slice(1),rs[0]).filter(x=>x.f===f);if(q.length)setTimeout(()=>toast(`Atenção: ${f.nome} fica com ${fmtMin(q[0].m)} de descanso antes de ${brs(q[0].d)}, menos que ${LIM.inter}h.`),50)}
    return true};
}
const selHor=(idn,sid,v,w)=>{const st=setor(sid),ts=st?['A','I','F'].filter(t=>st.hor&&st.hor[t]):[];const hs=horL().filter(h=>ts.includes(h.turno)&&!(w==='dom'&&h.semDom));
  return `<select id="${idn}">${hs.length?'':'<option value="">Nenhum horário no setor</option>'}${hs.map(h=>`<option value="${h.id}"${h.id===v?' selected':''}>${esc((h.nome.startsWith(turNome(h))?'':turNome(h)+' · ')+h.nome+' ('+((x=>ini(x)+' às '+x.split('-').pop())(w==='dom'&&h.dom?h.dom:h.sem))+')')}</option>`).join('')}</select>`};
function dlgFunc(id,pre){
  const f=S.func.find(x=>x.id===id)||Object.assign({nome:'',mat:'',setorId:UI.fsetor||setoresL()[0]?.id,fs:1,fc:3,rod:'FA',tSem:'A',tDom:'A',pri:'',adm:TK,exp:{d30:'pendente',d90:'pendente'}},pre||{});
  const cand=S.cand.find(c=>c.id===f.cand),ex=f.exp||{d30:'renovado',d90:'efetivado'};
  open(`<h2>${id?'Editar colaborador':'Novo colaborador'}</h2><p class="sub">${esc(loja().nome)}</p><div class="fg">
  <label class="full">Nome<input type="text" id="nome" value="${esc(f.nome)}"></label>
  <label>Matrícula<input type="text" id="mat" value="${esc(f.mat)}"></label><label>Admissão<input type="date" id="adm" value="${f.adm}"></label>
  <label>Setor${sel('set',setoresL().map(s=>[s.id,s.nome]),f.setorId)}</label><label>Rodízio de domingo${sel('rod',Object.entries(ROD),f.rod)}</label>
  <label>Folga semanal${sel('fs',days6,f.fs)}</label><label id="lfc">Folga compensatória${sel('fc',days6,f.fc)}</label>
  <label>Horário de seg. a sáb.${selHor('hsem',f.setorId,f.hSem||(setor(f.setorId)?.hor||{})[f.tSem],'sem')}</label><label id="lhdom">Horário no domingo${selHor('hdom',f.setorId,f.hDom||(setor(f.setorId)?.hor||{})[f.tDom],'dom')}</label>
  <p class="full mut" id="ndnota" style="font-size:13px;margin:-4px 0 0"><span id="ndtxt">Não trabalha domingo</span>: fica fora do rodízio, o domingo é sempre folga (FD) e não há folga compensatória. Vale com qualquer horário.</p>
  <label class="full">Prioridade entre intermediários${sel('pri',[['','Sem prioridade'],[1,'1: cobre a abertura primeiro'],[2,'2: cobre o fechamento primeiro']],f.pri||'')}</label>
  <fieldset><legend>Período de experiência</legend><div class="fg"><label>Prazo de 30 dias${sel('e30',[['pendente','Pendente'],['renovado','Renovado'],['nao','Não renovar']],ex.d30)}</label><label>Prazo de 90 dias${sel('e90',[['pendente','Pendente'],['efetivado','Efetivado'],['nao','Não efetivar']],ex.d90)}</label></div><p class="mut" style="font-size:13px;margin:8px 0 0">Vencimentos calculados pela admissão: 30 dias em ${br(addD(parse(f.adm),29))} e 90 dias em ${br(addD(parse(f.adm),89))}.</p></fieldset>
  ${cand?`<fieldset><legend>Do processo seletivo</legend><p style="margin:0 0 6px;font-size:14px">Origem: ${esc(cand.origem)} · ${cand.ent.length} ${cand.ent.length===1?'entrevista':'entrevistas'}</p><ul class="ents">${cand.ent.map(x=>`<li>${br(x.data)} · ${esc(x.tipo)} · ${esc(x.quem)}${x.nota?` · nota ${x.nota}`:''}<small>${esc(x.parecer||x.res)}</small></li>`).join('')}</ul></fieldset>`:''}</div>${acts()}`);
  onOk=()=>{const o={nome:val('nome').toUpperCase(),mat:val('mat'),adm:val('adm')||TK,setorId:val('set'),rod:val('rod'),fs:+val('fs'),fc:+val('fc'),hSem:val('hsem'),hDom:val('hdom'),tSem:(HOR(val('hsem'))||{}).turno,tDom:(HOR(val('hdom'))||{}).turno,pri:val('pri')?+val('pri'):null,exp:{d30:val('e30'),d90:val('e90')}};
    if(o.rod==='ND'||(HOR(o.hSem)||{}).semDom){o.hDom=o.hSem;o.tDom=o.tSem;o.fc=f.fc&&f.fc!==o.fs?f.fc:(o.fs%6)+1}
    if(!o.nome)return 'Informe o nome.';if(o.fs===o.fc)return 'Escolha dois dias de folga diferentes.';if(!o.setorId)return 'Cadastre um setor antes.';if(!o.hSem||!o.hDom)return 'Escolha os horários. Se a lista estiver vazia, cadastre o horário no quadro de horários e ligue o turno ao setor.';
    if(o.exp.d90==='efetivado'&&o.exp.d30==='pendente')o.exp.d30='renovado';
    if(id)Object.assign(f,o);else{const nid=uid();S.func.push({id:nid,lojaId:S.loja,status:'ativo',cand:f.cand,...o});const c=S.cand.find(x=>x.id===f.cand);if(c){c.etapa='Admitido';c.funcId=nid}}
    log(`${id?'Editou':'Cadastrou'} o funcionário ${o.nome}`);return true};
  const ndSync=()=>{const hd=(HOR(val('hsem'))||{}).semDom,nd=val('rod')==='ND'||hd;document.getElementById('ndtxt').textContent=hd&&val('rod')!=='ND'?'O horário escolhido tem folga no domingo':'Não trabalha domingo';['lfc','lhdom'].forEach(x=>document.getElementById(x).style.display=nd?'none':'');document.getElementById('ndnota').style.display=nd?'':'none'};
  document.getElementById('rod').addEventListener('change',ndSync);document.getElementById('hsem').addEventListener('change',ndSync);ndSync();
}
function dlgDesl(id){
  const f=S.func.find(x=>x.id===id);
  open(`<h2>Desligar ${esc(f.nome)}</h2><p class="sub">Sai da escala a partir da data e vai para a quarentena, com o histórico preservado.</p><div class="fg"><label>Data do desligamento<input type="date" id="dd" value="${TK}"></label><label>Motivo${sel('mot',['Pedido de demissão','Dispensa sem justa causa','Dispensa por justa causa','Término do contrato de experiência','Acordo entre as partes','Outro'].map(x=>[x,x]),'')}</label></div>${acts()}`);
  onOk=()=>{f.status='desligado';f.desl={data:val('dd')||TK,motivo:val('mot')};log(`Desligou ${f.nome} em ${br(f.desl.data)}`);return true};
}
function dlgSetor(id){
  const s=setor(id)||{nome:'',quadro:1,prio:'A',hor:{A:'',I:'',F:''},min:{sem:{A:1,I:0,F:1},dom:{A:1,I:0,F:1}}};
  const hs=horL();
  open(`<h2>${id?'Editar setor':'Novo setor'}</h2><p class="sub">Escolha o horário padrão de cada turno no quadro de horários da loja. Quem cobre um turno por remanejamento recebe esse horário.</p><div class="fg">
  <label>Nome<input type="text" id="nome" value="${esc(s.nome)}"></label><label>Quadro total<input type="number" id="q" min="0" value="${s.quadro}"></label>
  <fieldset><legend>Turnos do setor</legend><p class="mut" style="font-size:13px;margin:0 0 8px">Um turno diferenciado (ex.: Madrugada) entra na linha em que ele conta, com o mínimo dessa linha.</p>${hs.length?`<div class="h2c">${['A','I','F'].map(t=>`<span class="tag t-${t}">${TURNO[t]}</span>${sel('hr'+t,[['','Sem este turno'],...hs.filter(h=>h.turno===t).map(h=>[h.id,(TUR(h.turnoId).base?'':TUR(h.turnoId).nome+' · ')+h.nome+' · '+fmtH(h.sem)])],s.hor[t])}`).join('')}</div>`:'<p class="mut" style="margin:0">Ainda não há horários nesta loja. Cadastre primeiro em Cadastros e ajustes &gt; Quadro de horários.</p>'}</fieldset>
  <fieldset><legend>Mínimo de pessoas</legend><div class="h3c"><span></span><b>Seg. a sáb.</b><b>Domingo</b>${['A','I','F'].map(t=>`<span class="tag t-${t}">${TURNO[t]}</span><input type="number" min="0" id="m${t}sem" value="${s.min.sem[t]}" aria-label="Mínimo ${TURNO[t]} seg. a sáb."><input type="number" min="0" id="m${t}dom" value="${s.min.dom[t]}" aria-label="Mínimo ${TURNO[t]} domingo">`).join('')}</div></fieldset>
  <label class="full">Prioridade quando faltam pessoas na abertura e no fechamento${sel('prio',[['A','Abertura'],['F','Fechamento']],s.prio)}</label></div>${acts()}`);
  onOk=()=>{const nome=val('nome').toUpperCase();if(!nome)return 'Informe o nome do setor.';
    const hor={},min={sem:{},dom:{}};for(const t of ['A','I','F']){hor[t]=dlg.querySelector('#hr'+t)?val('hr'+t):(s.hor[t]||'');for(const w of ['sem','dom'])min[w][t]=Math.max(0,+val('m'+t+w)||0)}
    if(!hor.A&&!hor.I&&!hor.F)return 'Escolha o horário de pelo menos um turno.';
    const o={nome,quadro:Math.max(0,+val('q')||0),prio:val('prio'),hor,min};
    if(id){const sem=['A','I','F'].filter(t=>!hor[t]&&ativos(id).some(f=>f.tSem===t||f.tDom===t));if(sem.length)return `Há colaboradores no turno de ${sem.map(t=>TURNO[t].toLowerCase()).join(' e ')}. Mude o horário deles antes de tirar o turno do setor.`;Object.assign(s,o)}
    else S.setores.push({id:uid(),lojaId:S.loja,...o});
    syncH();log(`${id?'Editou':'Cadastrou'} o setor ${nome}`);return true};
}
function dlgHor(id){
  const h=HOR(id)||{nome:'',turno:'A',turnoId:'tA',sem:'',dom:''};
  const usoS=S.setores.filter(x=>x.hor&&Object.values(x.hor).includes(id)),usoF=S.func.filter(f=>f.status==='ativo'&&(f.hSem===id||f.hDom===id));
  open(`<h2>${id?'Editar horário':'Novo horário'}</h2><p class="sub">Formato entrada-intervalo-volta-saída, por exemplo 07:00-11:30-13:00-16:54. Em branco no domingo, vale o horário da semana.</p><div class="fg">
  <label class="full">Nome<input type="text" id="nome" value="${esc(h.nome)}" placeholder="Ex.: Abertura padaria"></label>
  <label>Turno${sel('tu',turOpts(),h.turnoId)}</label><p class="mut" style="font-size:13px;margin:22px 0 0">Falta um turno? Crie em <b>Turnos</b>, no topo desta tela.</p>
  <label>Seg. a sáb.<input type="text" id="hs" value="${esc(h.sem)}" placeholder="07:00-11:30-13:00-16:54"></label><label>Domingo<input type="text" id="hd" value="${esc(h.dom)}" placeholder="Igual à semana"${h.semDom?' disabled':''}></label>
  <label class="full chk"><input type="checkbox" id="hsd"${h.semDom?' checked':''}> Folga no domingo (sem expediente). Quem usa este horário na semana não trabalha no domingo e fica fora do rodízio.</label></div>
  ${id?`<p class="mut" style="font-size:14px">Usado por ${usoS.length} ${usoS.length===1?'setor':'setores'} e ${usoF.length} ${usoF.length===1?'colaborador':'colaboradores'}. Mudar o horário atualiza a escala de todos eles.</p>`:''}
  ${acts(id&&!usoS.length&&!usoF.length?'<button class="btn ghost left" data-act="delhor" data-edit>Excluir</button>':'')}`);
  onOk=()=>{const o={nome:val('nome'),turnoId:val('tu'),turno:TUR(val('tu')).papel,sem:val('hs'),dom:val('hd'),semDom:dlg.querySelector('#hsd').checked};if(/^folga$/i.test(o.dom)){o.semDom=true}if(o.semDom)o.dom='';if(!o.sem)return 'Informe o horário de segunda a sábado.';
    for(const x of [o.sem,o.dom])if(x&&!HRE.test(x))return 'Horário inválido: use 07:00-11:30-13:00-16:54.';
    if(!o.nome)o.nome=TUR(o.turnoId).nome+' '+ini(o.sem);
    if(id&&o.turno!==h.turno&&(usoS.length||usoF.length))return 'Este horário está em uso e o turno novo conta em outra linha da cobertura. Crie um horário novo para ele.';
    if(id)Object.assign(h,o);else S.horarios.push({id:uid(),lojaId:S.loja,...o});syncH();log(`${id?'Editou':'Cadastrou'} o horário ${o.nome}`);return true};
  onOk.id=id;
  const hsd=dlg.querySelector('#hsd');hsd.addEventListener('change',()=>{const i=dlg.querySelector('#hd');i.disabled=hsd.checked;if(hsd.checked)i.value=''});
}
function dlgTurno(id){
  const t=TUR(id)||{nome:'',sigla:'',papel:'A'};
  const uso=S.horarios.filter(h=>h.turnoId===id);
  open(`<h2>${id?'Editar turno':'Novo turno'}</h2><p class="sub">Os turnos valem para todas as lojas. Cada turno conta em uma das três linhas de cobertura da escala, que têm os mínimos de cada setor e o remanejamento automático.</p><div class="fg">
  <label>Nome<input type="text" id="nome" value="${esc(t.nome)}" placeholder="Ex.: Madrugada"></label><label>Sigla na escala<input type="text" id="sg" maxlength="3" value="${esc(t.sigla)}" placeholder="Ex.: M"></label>
  <label class="full">Conta na cobertura de${t.base?`<input type="text" value="${PAPEL[t.papel]}" disabled>`:sel('pp',[['A','Abertura'],['I','Intermediário'],['F','Fechamento']],t.papel)}</label></div>
  ${t.base?'<p class="mut" style="font-size:14px">Este é um dos três turnos principais: dá para mudar o nome e a sigla, mas não a linha de cobertura.</p>':''}
  <p class="mut" style="font-size:14px">Quem não trabalha no domingo não precisa de turno próprio: no cadastro do colaborador, escolha "Não trabalha domingo" em Rodízio de domingo.</p>
  ${id?`<p class="mut" style="font-size:14px">Usado em ${uso.length} ${uso.length===1?'horário':'horários'}.</p>`:''}
  ${id&&!t.base&&uso.length?`<div class="fg"><label class="full">Ao excluir, passar ${uso.length===1?'o horário':'os '+uso.length+' horários'} para o turno${sel('tdest',S.turnos.filter(x=>x.id!==id&&x.papel===t.papel).map(x=>[x.id,x.nome]),'t'+t.papel)}</label></div>`:''}
  ${acts(id&&!t.base?'<button class="btn ghost left" data-act="deltur" data-edit>Excluir turno</button>':'')}`);
  onOk=()=>{const nome=val('nome'),sigla=(val('sg')||nome[0]||'').toUpperCase().slice(0,3);if(!nome)return 'Informe o nome do turno.';
    if(['FS','FC','FD','FA','AT','FE','FER','DES'].includes(sigla))return 'Essa sigla já é usada para folgas e ausências. Escolha outra.';
    if(S.turnos.some(x=>x.id!==id&&x.nome.toLowerCase()===nome.toLowerCase()))return 'Já existe um turno com esse nome.';
    const papel=t.base?t.papel:val('pp');if(id&&papel!==t.papel&&uso.length)return 'Este turno já tem horários: para contar em outra linha, crie um turno novo.';
    if(id)Object.assign(t,{nome,sigla,papel});else S.turnos.push({id:uid(),nome,sigla,papel,base:false});syncTurnos();syncH();log(`${id?'Editou':'Cadastrou'} o turno ${nome}`);return true};
  onOk.id=id;
}
function dlgLoja(id){
  const l=S.lojas.find(x=>x.id===id)||{nome:'',cidade:'',cod:''};
  open(`<h2>${id?'Editar loja':'Nova loja'}</h2><p class="sub">${id?'':'A loja nova pode começar com os setores e horários de outra loja.'}</p><div class="fg"><label>Nome<input type="text" id="nome" value="${esc(l.nome)}"></label><label>Código<input type="text" id="cod" value="${esc(l.cod)}"></label><label class="full">Cidade ou bairro<input type="text" id="cid" value="${esc(l.cidade)}"></label><label class="full">Gerência (conversa no WhatsApp)<input type="text" id="gn" value="${esc(l.ger?l.ger.nome:'')}"></label>
  ${id||!S.lojas.length?'':`<label class="full">Copiar setores e quadro de horários de${sel('cp',[['','Não copiar'],...S.lojas.map(x=>[x.id,x.nome])],S.loja)}</label>`}</div>${acts()}`);
  onOk=()=>{const nome=val('nome');if(!nome)return 'Informe o nome da loja.';
    const ger={nome:val('gn')||'Gerência '+nome};
    if(id)Object.assign(l,{nome,cod:val('cod'),cidade:val('cid'),ger});
    else{const nid=uid(),cp=dlg.querySelector('#cp')?val('cp'):'';S.lojas.push({id:nid,nome,cod:val('cod'),cidade:val('cid'),ger});if(!S.lojas.some(x=>x.id===S.loja)||S.lojas.length===1)S.loja=nid;
      if(cp){const mp={};S.horarios.filter(h=>h.lojaId===cp).forEach(h=>{const n={...h,id:uid(),lojaId:nid};mp[h.id]=n.id;S.horarios.push(n)});S.setores.filter(s=>s.lojaId===cp).forEach(s=>{const n={...JSON.parse(JSON.stringify(s)),id:uid(),lojaId:nid};n.hor={A:mp[s.hor.A]||'',I:mp[s.hor.I]||'',F:mp[s.hor.F]||''};S.setores.push(n)});syncH()}}
    log(`${id?'Editou':'Cadastrou'} a loja ${nome}`);return true};
}
function dlgFer(id){
  const x=S.fer.find(f=>f.id===id)||{data:TK,nome:'',tipo:'Nacional',lojas:'all',fechada:false,hor:{A:'',I:'',F:''},obs:''};
  open(`<h2>${id?'Editar data':'Nova data no calendário'}</h2><p class="sub">Deixe o horário em branco para manter o horário normal do setor naquele turno.</p><div class="fg">
  <label>Data<input type="date" id="dt" value="${x.data}"></label><label>Tipo${sel('tp',['Nacional','Estadual','Municipal','Data especial','Evento da loja'].map(v=>[v,v]),x.tipo)}</label>
  <label class="full">Nome<input type="text" id="nome" value="${esc(x.nome)}"></label>
  <label>Vale para${sel('lj',[['all','Todas as lojas'],[S.loja,loja().nome]],x.lojas)}</label><label class="chk"><input type="checkbox" id="fch"${x.fechada?' checked':''}>Loja fechada neste dia</label>
  <fieldset><legend>Horário especial por turno</legend><div class="h3c" style="grid-template-columns:auto minmax(0,1fr)">${['A','I','F'].map(t=>`<span class="tag t-${t}">${TURNO[t]}</span><input type="text" id="h${t}" value="${x.hor[t]}" placeholder="Horário normal" aria-label="Horário especial ${TURNO[t]}">`).join('')}</div></fieldset>
  <label class="full">Observação<input type="text" id="obs" value="${esc(x.obs)}"></label></div>${acts(id?'<button class="btn ghost left" data-act="delfer" data-edit>Excluir</button>':'')}`);
  onOk=()=>{const o={data:val('dt'),nome:val('nome'),tipo:val('tp'),lojas:val('lj'),fechada:dlg.querySelector('#fch').checked,hor:{},obs:val('obs')};
    if(!o.data||!o.nome)return 'Informe a data e o nome.';
    for(const t of ['A','I','F']){const h=val('h'+t);if(h&&!HRE.test(h))return `Horário inválido em ${TURNO[t]}.`;o.hor[t]=h}
    if(id)Object.assign(x,o);else S.fer.push({id:uid(),...o});
    log(`${id?'Editou':'Cadastrou'} o feriado ${o.nome} (${br(o.data)})`);return true};
  onOk.id=id;
}

/* ---------- navegação e eventos ---------- */
const ROUTES=Object.keys(V);
function render(){
  let h=location.hash.slice(1);if(h==='impressao')h='entrega';const r=ROUTES.includes(h)?h:'painel';
  if(UI.setor&&!setor(UI.setor))UI.setor='';
  if(S.lojas.length&&!S.lojas.some(l=>l.id===S.loja))S.loja=S.lojas[0].id;
  if(!S.lojas.length&&!['lojas','perfis'].includes(r)){location.hash='lojas';return}
  const rr=r==='quarentena'?'funcionarios':r;document.querySelectorAll('#tabs a').forEach(a=>a.classList.toggle('on',a.getAttribute('href')==='#'+rr));
  document.querySelectorAll('#tabs .grp').forEach(g=>{g.classList.toggle('on',!!g.querySelector('a.on'));g.classList.remove('open')});document.body.classList.remove('menu-open');$('#menuBtn').setAttribute('aria-expanded','false');
  {const a=document.querySelector('#tabs a.on'),g=a&&a.closest('.grp');$('#crumb').innerHTML=a?(g?esc(g.querySelector('.gbtn').textContent)+' › ':'')+'<b>'+esc(a.firstChild.textContent.trim())+'</b>'+(r==='quarentena'?' › <b>Desligados</b>':''):''}
  if(UI.perfil!=='editor'&&visLojas().length&&!visLojas().some(l=>l.id===S.loja))S.loja=visLojas()[0].id;
  $('#selLoja').innerHTML=visLojas().map(l=>`<option value="${l.id}"${l.id===S.loja?' selected':''}>${esc(l.nome)}</option>`).join('');
  document.body.classList.toggle('ro',isRO());document.body.classList.toggle('mob',MQ.matches);
  document.querySelector('#tabs a[href="#escala"]').classList.toggle('dirty',DIRTY>0);document.querySelector('#tabs [data-g=esc] .gbtn').classList.toggle('dirty',DIRTY>0);
  const xs=UI.perfil==='editor'?expLista().filter(([f,e])=>e.dec==='pendente'&&e.dias<=15):[];
  const top=xs.length?xs.map(([f,e])=>[f,e,urg(e)]).sort((a,b)=>b[2].n-a[2].n||a[1].dias-b[1].dias):[];
  main.innerHTML=(MQ.matches?'<p class="mobnote">No celular o sistema é para consulta rápida na visita à loja. Ajustes, cadastros e entrega ficam no computador.</p>':'')+(top.length&&r!=='funcionarios'?`<div class="cta ${top[0][2].n>=3?'crit':top[0][2].n===2?'urg':''}"><span><b>${top.length} ${top.length>1?'experiências pedem':'experiência pede'} decisão:</b> ${top.map(([f,e,u])=>`${esc(f.nome)} (${u.txt.toLowerCase()})`).join(', ')}.</span><a class="btn sm" href="#funcionarios">Decidir agora</a></div>`:'')+V[r]();
}
$('#menuBtn').addEventListener('click',()=>{const o=document.body.classList.toggle('menu-open');$('#menuBtn').setAttribute('aria-expanded',String(o))});
document.querySelectorAll('#tabs .gbtn').forEach(b=>b.addEventListener('click',e=>{if(MQ.matches)return;const g=b.closest('.grp'),o=!g.classList.contains('open');document.querySelectorAll('#tabs .grp').forEach(x=>x.classList.remove('open'));g.classList.toggle('open',o);e.stopPropagation()}));
document.addEventListener('click',e=>{if(!e.target.closest('#tabs .grp'))document.querySelectorAll('#tabs .grp.open').forEach(x=>x.classList.remove('open'))});
MQ.addEventListener('change',()=>render());
window.addEventListener('hashchange',()=>{render();window.scrollTo(0,0);if(DIRTY&&location.hash!=='#escala')toast('Há alterações não salvas na escala. Volte à Escala 5×2 para salvar.')});
$('#selLoja').addEventListener('change',e=>{S.loja=e.target.value;UI.setor='';UI.fsetor='';save();render()});
$('#selPerfil').addEventListener('change',e=>{UI.perfil=e.target.value;render();toast(PERF[UI.perfil].msg)});
if(NV){const lb=$('#selPerfil').closest('label');lb.outerHTML=`<span class="nv-user">${esc(NV.acesso.nome||NV.acesso.email)} · ${PERF[UI.perfil].nome}${NV.acesso.nivel==='ger'?' ('+esc(loja().nome)+')':''} <button class="link" id="nvSair">Sair</button></span>`;$('#nvSair').addEventListener('click',()=>nuvem.sair())}
main.addEventListener('change',e=>{
  const t=e.target;
  if(t.id==='fsetor'){UI.setor=t.value;UI.colab='';render()}
  else if(t.id==='fcolab'){UI.colab=t.value;render()}
  else if(t.id==='ffs'){UI.fsetor=t.value;render()}
  else if(t.id==='dia'&&t.value){UI.dia=t.value;render()}
});
document.addEventListener('change',e=>{if(!['impfile','impfile2'].includes(e.target.id)||!e.target.files[0])return;const r=new FileReader();r.onload=()=>{try{const x=JSON.parse(r.result);if(!x||!Array.isArray(x.lojas)||!Array.isArray(x.func))throw 0;S=x;norm();nvUsuarios();novoInicio();persist();VER++;close();location.hash=S.lojas.length?'painel':'lojas';render();toast('Cópia carregada.')}catch(err){const m='Arquivo inválido: use uma cópia baixada por este protótipo.';$('#err')?$('#err').textContent=m:toast(m)}};r.readAsText(e.target.files[0]);e.target.value=''});
dlg.addEventListener('change',e=>{if(e.target.id==='set'&&dlg.querySelector('#hsem')){for(const [k,w] of [['hsem','sem'],['hdom','dom']]){const o=dlg.querySelector('#'+k);o.outerHTML=selHor(k,e.target.value,'',w)}}});
dlg.addEventListener('input',e=>{if(e.target.id==='ztxt')dlg.querySelectorAll('#zbtn').forEach(a=>{a.href=zapLink(e.target.value)})});
main.addEventListener('input',e=>{if(e.target.id==='busca'){UI.busca=e.target.value;const p=e.target.selectionStart;render();const b=$('#busca');b.focus();b.setSelectionRange(p,p)}});
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-act]');if(!b)return;
  const a=b.dataset.act,id=b.dataset.id;
  const ro=isRO();
  if(a==='mes'){const v=+b.dataset.v;if(UI.per&&b.closest('.pnav')){const n=Math.round((UI.per.fim-UI.per.ini)/864e5)+1;UI.per={ini:addD(UI.per.ini,v*n),fim:addD(UI.per.fim,v*n)};UI.mes=new Date(UI.per.ini.getFullYear(),UI.per.ini.getMonth(),1)}else{UI.per=null;UI.mes=new Date(UI.mes.getFullYear(),UI.mes.getMonth()+v,1)}render()}
  else if(a==='perabrir'){UI.perOpen=true;render();const x=$('#pini');x&&x.focus()}
  else if(a==='permes'){UI.per=null;UI.perOpen=false;render()}
  else if(a==='peraplicar'){const i=$('#pini').value,f=$('#pfim').value;if(!i||!f){toast('Escolha as duas datas.');return}let di=parse(i),df=parse(f);if(df<di)[di,df]=[df,di];const n=Math.round((df-di)/864e5)+1;if(n>93){toast('Escolha um período de até 93 dias.');return}
    UI.per={ini:di,fim:df};UI.mes=new Date(di.getFullYear(),di.getMonth(),1);UI.perOpen=false;if(n<=31&&di.getDate()===1&&df.getDate()===new Date(df.getFullYear(),df.getMonth()+1,0).getDate()&&di.getMonth()===df.getMonth())UI.per=null;render()}
  else if(a==='hoje'){UI.dia=TK;render()}
  else if(a==='abrir'){S.loja=id;UI.setor='';save();location.hash='painel';render()}
  else if(a==='print'){try{window.print()}catch(err){}toast('Na versão final este botão abre a impressão. Cada folha sai numa página.')}
  else if(a==='copiar'){navigator.clipboard.writeText(resumo).then(()=>toast('Resumo copiado. Cole no e-mail ou no relatório.'),()=>toast('Não foi possível copiar neste navegador.'))}
  else if(a==='close')close();
  else if(a==='sobre')dlgSobre();
  else if(a==='liberar'&&!ro)dlgUsr(null,{nome:b.dataset.nome,email:b.dataset.email,nivel:'ger'});
  else if(a==='recusar'&&!ro){if(!confirma(b,'Confirmar recusa'))return;nuvem.recusarPedido(b.dataset.email).then(()=>{render();toast('Pedido recusado.')})}
  else if(a==='modo'){UI.modo=b.dataset.v;render()}
  else if(a==='gap')dlgGap(b.dataset.s,b.dataset.k,b.dataset.t);
  else if(a==='zapexp'){const f=S.func.find(x=>x.id===id),e=expInfo(f),im=impactoExp(f),s=setor(f.setorId);dlgZap('Experiência a vencer: '+f.nome,`Kostta ${loja().nome}: o período de experiência de ${e.etapa} dias de ${f.nome} (${s.nome}, ${TURNO[f.tSem].toLowerCase()}) vence em ${br(e.venc)}. ${e.dec==='nao'?'Decisão: não renovar.':'Ainda sem decisão de '+(e.etapa===30?'renovação':'efetivação')+'.'} ${im.extra>0?`Se sair, ${im.extra} turnos do setor ficam abaixo do mínimo nos 30 dias seguintes; é preciso planejar a cobertura.`:'Se sair, a cobertura do setor se mantém.'}`,f.lojaId)}
  else if(a==='zaprel'){dlgZap('Remanejamentos e cobertura',resumo,S.loja)}
  else if(a==='zapopen'){S.hist.unshift({t:stamp(),u:'Fábio',m:'Abriu o WhatsApp para notificar: '+dlg.querySelector('h2').textContent});save()}
  else if(a==='zapcopy'){navigator.clipboard.writeText($('#ztxt').value).then(()=>toast('Mensagem copiada.'),()=>toast('Não foi possível copiar neste navegador.'))}
  else if(a==='cand')dlgCand(id);
  else if(ro){}
  else if(a==='voltar'){if(UNDO.length){restaurar(UNDO.pop());DIRTY--;if(!DIRTY)SNAP=null;render();toast('Voltou um passo.')}}
  else if(a==='descartar'){if(SNAP){restaurar(SNAP);UNDO=[];DIRTY=0;SNAP=null;render();toast('Alterações não salvas foram desfeitas.')}}
  else if(a==='salvar')dlgSalvar();
  else if(a==='expdec'){const f=S.func.find(x=>x.id===id),e=expInfo(f)||{etapa:f.exp.d30==='nao'?30:90},k=e.etapa===30?'d30':'d90',v=b.dataset.v;f.exp[k]=v==='ok'?(k==='d30'?'renovado':'efetivado'):v;log(`Experiência de ${f.nome}: ${v==='ok'?(k==='d30'?'renovada':'efetivada'):v==='nao'?'não será renovada':'voltou para pendente'}`);save();render();toast(v==='nao'?'Registrado. A escala já conta com a saída depois do vencimento.':'Decisão registrada.')}
  else if(a==='contdir')dlgContDir();
  else if(a==='addent'){const c=S.cand.find(x=>x.id===id);c.ent.push({data:val('ed'),tipo:val('et'),quem:val('eq'),nota:+val('en'),res:val('er'),parecer:val('ep')});if(val('er')==='Aprovado')c.etapa='Aprovado';else if(val('er')==='Reprovado')c.etapa='Reprovado';else if(val('et')==='Entrevista gestor'||val('er')==='Segue para o gestor')c.etapa=c.etapa==='Triagem'||c.etapa==='Entrevista RH'?'Entrevista gestor':c.etapa;log(`Registrou ${val('et').toLowerCase()} de ${c.nome}`);save();dlgCand(id);render();toast('Entrevista registrada.')}
  else if(a==='admitir'){const c=S.cand.find(x=>x.id===id);close();dlgFunc(null,{nome:c.nome,setorId:c.setorId,tSem:c.turno,tDom:c.turno,cand:c.id,adm:TK,exp:{d30:'pendente',d90:'pendente'}})}
  else if(a==='apsug'){const sg=SUGS[+b.dataset.i];if(sg){antes();aplicar(sg);save();close();render();toast('Ajuste aplicado. Dá para desfazer na lista de ajustes.')}}
  else if(a==='todas'){const ss=UI.setor?[setor(UI.setor)]:setoresL();antes();const n=aplicarTodas(ss);if(!n){UNDO.pop();DIRTY--;if(!DIRTY)SNAP=null}save();render();toast(n?`${n} ajustes aplicados. Confira os tracejados na escala.`:'Nenhuma sugestão aplicável.')}
  else if(a==='desfazer'){const x=S.ajustes.find(y=>y.id===id);if(x){antes();desfazer(x);save();render();toast('Ajuste desfeito.')}}
  else if(a==='desfazertudo'){antes();S.ajustes.filter(x=>x.lojaId===S.loja&&perMeses().includes(x.mes)).forEach(desfazer);save();render();toast('Ajustes do mês desfeitos.')}
  else if(a==='quadro'){close();dlgQuadro()}
  else if(a==='apfix'){const x=FIX[+b.dataset.i];if(x){antes();x.f[x.campo]=x.para;log('Folga fixa alterada: '+x.txt);save();close();render();toast('Cadastro atualizado e escala recalculada.')}}
  else if(a==='finalizar'){close();if(DIRTY){toast('Salve as alterações antes de finalizar.');dlgSalvar(dlgFinal)}else dlgFinal()}
  else if(a==='ok'&&onOk){const r=onOk();if(r===true){save();close();render();toast(DIRTY?'Alteração feita. Salve quando terminar de revisar.':'Alteração salva e registrada no histórico.')}else $('#err').textContent=r||''}
  else if(a==='delfer'){const fid=onOk&&onOk.id;const x=S.fer.find(f=>f.id===fid);S.fer=S.fer.filter(f=>f.id!==fid);x&&log(`Excluiu o feriado ${x.nome}`);save();close();render();toast('Feriado excluído.')}
  else if(a==='reset'){if(dlg.contains(b)&&!confirma(b,'Confirmar: restaurar exemplo'))return;S=seed();norm();nvUsuarios();novoInicio();persist();VER++;close();location.hash='painel';render();toast('Dados de exemplo restaurados.')}
  else if(a==='dados'&&!ro)dlgDados();
  else if(a==='exportar'){const nome='kostta-rh-'+TK+'.json',txt=JSON.stringify(S,null,1);
    (DL?DL.save({filename:nome,data:txt}).then(()=>toast('Cópia baixada. Use "Carregar cópia" para voltar a ela.'),()=>toast('Download cancelado.')):Promise.resolve(baixar(nome,txt)))}
  else if(a==='zerar'&&!ro){if(!confirma(b,'Confirmar: apagar tudo'))return;const fer=$('#kfer').checked?S.fer:[];const dir=S.contatos&&S.contatos.dir;
    S={lojas:[],setores:[],horarios:[],org:[],func:[],occ:{},ref:S.ref||'2026-12-06',hist:[],fer,cand:[],loja:'',contatos:{dir:dir||{nome:'Diretoria'}}};norm();nvUsuarios();novoInicio();
    S.hist.unshift({t:stamp(),u:'Fábio',m:'Zerou os dados do protótipo'});persist();VER++;close();location.hash='lojas';render();toast('Dados zerados. Cadastre a primeira loja.')}
  else if((a==='dzfunc'||a==='dzloja')&&!ro){const lid=$('#dl').value,l=S.lojas.find(x=>x.id===lid);if(!l)return;
    if(!confirma(b,a==='dzloja'?'Confirmar: excluir '+l.nome:'Confirmar: tirar funcionários'))return;
    limparLoja(lid,a==='dzloja');novoInicio();log(a==='dzloja'?`Excluiu a loja ${l.nome}`:`Tirou os funcionários da ${l.nome}`);persist();close();if(a==='dzloja')location.hash='lojas';render();
    toast(a==='dzloja'?`${l.nome} excluída.`:`Funcionários da ${l.nome} removidos. Setores e horários mantidos.`)}
  else if(ro){if(a==='cell')toast(MQ.matches&&UI.perfil==='editor'?'No celular a escala é só para consulta. Ajuste pelo computador.':PERF[UI.perfil].nome+': só leitura.')}
  else if(a==='cell')dlgCell(b.dataset.f,b.dataset.k);
  else if(a==='func')dlgFunc(id);
  else if(a==='desl')dlgDesl(id);
  else if(a==='reat'){const f=S.func.find(x=>x.id===id);f.status='ativo';delete f.desl;log(`Reativou ${f.nome}`);render();toast(`${f.nome} voltou para a escala.`)}
  else if(a==='setor')dlgSetor(id);
  else if(a==='loja')dlgLoja(id);
  else if(a==='fer')dlgFer(id);
  else if(a==='fernac'){const N=[['2027-01-01','Confraternização Universal','Nacional'],['2027-02-08','Carnaval (segunda)','Data especial'],['2027-02-09','Carnaval (terça)','Data especial'],['2027-02-10','Quarta-feira de Cinzas','Data especial'],['2027-03-26','Sexta-feira Santa','Nacional'],['2027-04-21','Tiradentes','Nacional'],['2027-05-01','Dia do Trabalho','Nacional'],['2027-05-27','Corpus Christi','Data especial'],['2027-09-07','Independência do Brasil','Nacional'],['2027-10-12','Nossa Senhora Aparecida','Nacional'],['2027-11-02','Finados','Nacional'],['2027-11-15','Proclamação da República','Nacional'],['2027-11-20','Dia Nacional de Zumbi e da Consciência Negra','Nacional'],['2027-12-24','Véspera de Natal','Data especial'],['2027-12-25','Natal','Nacional'],['2027-12-31','Véspera de Ano-Novo','Data especial']];
    let n=0;for(const [d,nome,tipo] of N){if(S.fer.some(x=>x.data===d&&x.lojas==='all'))continue;S.fer.push({id:uid(),data:d,nome,tipo,lojas:'all',fechada:nome==='Natal',hor:{A:'',I:'',F:''},obs:tipo==='Data especial'?'Ponto facultativo ou data comercial: confirme o horário':'Confirme se a loja abre e o horário'});n++}
    log(`Cadastrou ${n} feriados e datas de 2027`);save();render();toast(n?`${n} datas de 2027 incluídas. Confira se a loja abre e o horário de cada uma.`:'As datas de 2027 já estavam no calendário.')}
  else if(a==='org')dlgOrg(id);
  else if(a==='orgpadrao'){orgPadrao(S.loja);log('Criou o organograma padrão da '+loja().nome);save();render();toast('Estrutura padrão criada. Edite as funções e os titulares.')}
  else if(a==='delorg'){const oid=onOk&&onOk.id,x=S.org.find(o=>o.id===oid);if(x){S.org.filter(o=>o.pai===oid).forEach(o=>o.pai=x.pai);S.org=S.org.filter(o=>o.id!==oid);log(`Excluiu a função ${x.cargo} do organograma`)}save();close();render();toast('Função excluída. Quem respondia a ela passou para o nível acima.')}
  else if(a==='tur')dlgTurno(id);
  else if(a==='deltur'){const tid=onOk&&onOk.id,x=TUR(tid);if(x&&!x.base){const dsel=dlg.querySelector('#tdest'),dest=TUR(dsel?dsel.value:'t'+x.papel)||TUR('t'+x.papel),us=S.horarios.filter(h=>h.turnoId===tid);if(!confirma(b,us.length?`Confirmar? ${us.length} ${us.length===1?'horário passa':'horários passam'} para ${dest.nome}`:'Confirmar exclusão?'))return;us.forEach(h=>{h.turnoId=dest.id;h.turno=dest.papel});S.turnos=S.turnos.filter(t=>t.id!==tid);syncTurnos();syncH();log(`Excluiu o turno ${x.nome}`+(us.length?` e passou ${us.length} ${us.length===1?'horário':'horários'} para ${dest.nome}`:''))}save();close();render();toast('Turno excluído.')}
  else if(a==='usr')dlgUsr(id);
  else if(a==='hor')dlgHor(id);
  else if(a==='delhor'){const hid=onOk&&onOk.id;const x=HOR(hid);S.horarios=S.horarios.filter(h=>h.id!==hid);x&&log(`Excluiu o horário ${x.nome}`);save();close();render();toast('Horário excluído.')}
  else if(a==='delusr'){const uid_=onOk&&onOk.id;const x=S.usuarios.find(u=>u.id===uid_);S.usuarios=S.usuarios.filter(u=>u.id!==uid_);x&&log(`Excluiu o acesso de ${x.nome}`);save();close();render();toast('Acesso excluído.')}
});
ov.addEventListener('click',e=>{if(e.target===ov)close()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')close();if(e.key==='Enter'&&e.target.matches('[data-act][tabindex]'))e.target.click()});
render();
}
