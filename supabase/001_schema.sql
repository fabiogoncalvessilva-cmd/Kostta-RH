-- Escala de Trabalho Kostta: esquema inicial (rascunho para o app instalável)
-- Espelha os dados do protótipo v15, para que a "cópia" (.json) baixada importe sem perdas.
-- IDs em texto: os IDs do protótipo são mantidos na importação.

create extension if not exists pgcrypto;

create table lojas (
  id text primary key default gen_random_uuid()::text,
  cod text, nome text not null, cidade text,
  gerencia_contato text,                      -- conversa do WhatsApp da gerência
  ativa boolean not null default true
);

create table turnos (                          -- globais à rede
  id text primary key default gen_random_uuid()::text,
  nome text not null unique, sigla text not null,
  papel char(1) not null check (papel in ('A','I','F')),  -- linha de cobertura
  base boolean not null default false
);

create table horarios (                        -- quadro de horários da loja
  id text primary key default gen_random_uuid()::text,
  loja_id text not null references lojas(id) on delete cascade,
  turno_id text not null references turnos(id),
  nome text not null,
  semana text not null,                        -- 07:00-11:30-13:00-16:54
  domingo text                                 -- vazio = igual à semana
);

create table setores (
  id text primary key default gen_random_uuid()::text,
  loja_id text not null references lojas(id) on delete cascade,
  nome text not null, quadro int not null default 0,
  prioridade char(1) not null default 'A' check (prioridade in ('A','F')),
  horario_a text references horarios(id), horario_i text references horarios(id), horario_f text references horarios(id),
  min_sem_a int default 0, min_sem_i int default 0, min_sem_f int default 0,
  min_dom_a int default 0, min_dom_i int default 0, min_dom_f int default 0
);

create table colaboradores (
  id text primary key default gen_random_uuid()::text,
  loja_id text not null references lojas(id),
  setor_id text references setores(id),
  nome text not null, matricula text, admissao date,
  folga_semanal int check (folga_semanal between 1 and 6),
  folga_compensatoria int check (folga_compensatoria between 1 and 6),
  rodizio text check (rodizio in ('FA','FB','MA','MB','MC')),
  horario_semana text references horarios(id), horario_domingo text references horarios(id),
  prioridade_interm int,                       -- 1 cobre abertura, 2 cobre fechamento
  exp_30 text default 'pendente', exp_90 text default 'pendente',
  situacao text not null default 'ativo',     -- ativo | desligado
  candidato_id text
);

create table desligamentos (                   -- quarentena permanente
  colaborador_id text primary key references colaboradores(id),
  data date not null, motivo text
);

create table ocorrencias (                     -- exceções da escala por dia
  colaborador_id text references colaboradores(id) on delete cascade,
  data date not null,
  codigo text,                                 -- FA AT FE FS FC A I F
  hora_extra jsonb,                            -- {t, ini|fim, min}
  ajuste text,                                 -- texto do ajuste aplicado
  primary key (colaborador_id, data)
);

create table ajustes (
  id text primary key default gen_random_uuid()::text,
  loja_id text references lojas(id), mes text, setor text, texto text, tipo text,
  avisar_ate date, criado_em text, mudancas jsonb
);

create table escalas_publicadas (
  id text primary key default gen_random_uuid()::text,
  loja_id text references lojas(id), mes text, versao int,
  publicada_em text, assinatura bigint, turnos_descobertos int
);

create table calendario (                      -- feriados e eventos
  id text primary key default gen_random_uuid()::text,
  data date not null, nome text not null, tipo text,
  loja_id text references lojas(id),           -- nulo = todas as lojas
  loja_fechada boolean default false,
  horario_a text, horario_i text, horario_f text, obs text
);

create table candidatos (
  id text primary key default gen_random_uuid()::text,
  loja_id text references lojas(id), setor_id text references setores(id),
  nome text not null, telefone text, turno char(1), etapa text, origem text,
  disponivel_domingo boolean, obs text, criado_em date, colaborador_id text
);

create table entrevistas (
  id text primary key default gen_random_uuid()::text,
  candidato_id text references candidatos(id) on delete cascade,
  data date, tipo text, entrevistador text, nota int, parecer text, resultado text
);

create table organograma (
  id text primary key default gen_random_uuid()::text,
  loja_id text references lojas(id) on delete cascade,
  funcao text not null, responde_a text references organograma(id),
  titular text, setor_id text references setores(id), responsabilidades text[]
);

create table perfis (                          -- ligado ao login do Supabase
  user_id uuid primary key references auth.users(id),
  nome text, email text,
  nivel text not null check (nivel in ('rh','dir','ger','col')),
  loja_id text references lojas(id)            -- só para gerente de loja / colaborador
);

create table auditoria (
  id bigserial primary key, quando timestamptz default now(),
  usuario text, mensagem text, tabela text, registro text, antes jsonb, depois jsonb
);

-- Acesso (RLS): RH grava tudo; Diretoria lê tudo; gerente lê a própria loja.
-- As políticas completas entram na próxima migração, junto com o login.
