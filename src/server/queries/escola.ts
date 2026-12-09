import "server-only";
import { sql } from "drizzle-orm";
import { db } from "../db";
import { exigirPapel } from "../sessao";

const linhas = async <T>(q: ReturnType<typeof sql>) => (await db.execute(q)).rows as T[];

// ── Início ─────────────────────────────────────────────────────────────────
export type AulaDoDia = { id: number; nivel: number; disciplina: string; professor: string | null; feita: boolean };

export async function aulasDoDia(dia: string) {
  await exigirPapel("fazerChamada");
  return linhas<AulaDoDia>(sql`
    select a.id, a.nivel_id as nivel, d.nome as disciplina, d.professor,
           exists (select 1 from presenca p where p.aula_id = a.id) as feita
    from aula a join disciplina d on d.id = a.disciplina_id
    where a.data = ${dia} order by a.nivel_id`);
}

export async function simuladosSemNotas(dia: string) {
  await exigirPapel("lancarNotas");
  return linhas<{ id: number; nivel: number; data: string }>(sql`
    select s.id, s.nivel_id as nivel, s.data::text as data from simulado s
    where s.data <= ${dia} and not exists (select 1 from resultado r where r.simulado_id = s.id)
    order by s.data desc, s.nivel_id limit 3`);
}

export type Alerta = { tipo: "frequencia_baixa" | "inatividade_simulado"; alunoId: number; nome: string; bolsista: boolean; valor: number };

export async function alertas() {
  await exigirPapel("verRelatorios");
  return linhas<Alerta>(sql`
    select v.tipo, v.aluno_id as "alunoId", a.nome, a.bolsista, v.valor::float as valor
    from v_alertas v join aluno a on a.id = v.aluno_id
    order by a.bolsista desc, v.tipo, v.valor, a.nome`);
}

// ── Alunos ─────────────────────────────────────────────────────────────────
export type AlunoLinha = {
  id: number; nome: string; nivel: number | null; bolsista: boolean; situacao: string;
  frequencia: number | null; media: number | null; atencao: boolean;
};

export async function listarAlunos() {
  await exigirPapel("verRelatorios");
  return linhas<AlunoLinha>(sql`
    select a.id, a.nome, m.nivel_id as nivel, a.bolsista, a.situacao,
           (select avg(presente)::float from v_frequencia_aluno f where f.aluno_id = a.id) as frequencia,
           (select avg(nota)::float from v_desempenho_aluno d where d.aluno_id = a.id) as media,
           exists (select 1 from v_alertas v where v.aluno_id = a.id) as atencao
    from aluno a
    left join lateral (select nivel_id from matricula_nivel mm where mm.aluno_id = a.id order by mm.inicio desc limit 1) m on true
    order by a.nome`);
}

export async function detalheAluno(id: number) {
  await exigirPapel("verRelatorios");
  const [a] = await linhas<AlunoLinha & { anoEscolar: string; fundacao: string | null; presencas: number; aulas: number; motivoSaida: string | null; dataSaida: string | null }>(sql`
    select a.id, a.nome, a.ano_escolar as "anoEscolar", a.fundacao, m.nivel_id as nivel, a.bolsista, a.situacao,
           a.motivo_saida as "motivoSaida", a.data_saida::text as "dataSaida",
           (select avg(presente)::float from v_frequencia_aluno f where f.aluno_id = a.id) as frequencia,
           (select coalesce(sum(presente), 0)::int from v_frequencia_aluno f where f.aluno_id = a.id) as presencas,
           (select count(*)::int from v_frequencia_aluno f where f.aluno_id = a.id) as aulas,
           (select avg(nota)::float from v_desempenho_aluno d where d.aluno_id = a.id) as media,
           exists (select 1 from v_alertas v where v.aluno_id = a.id) as atencao
    from aluno a
    left join lateral (select nivel_id from matricula_nivel mm where mm.aluno_id = a.id order by mm.inicio desc limit 1) m on true
    where a.id = ${id}`);
  if (!a) return null;
  const areas = await linhas<{ area: string; media: number | null }>(sql`
    select x.area, x.media::float as media from (
      select 'Geometria' as area, avg(geometria) as media, 1 as o from v_desempenho_aluno where aluno_id = ${id} and status = 'fez'
      union all select 'Teoria dos Números', avg(teoria_numeros), 2 from v_desempenho_aluno where aluno_id = ${id} and status = 'fez'
      union all select 'Combinatória', avg(combinatoria), 3 from v_desempenho_aluno where aluno_id = ${id} and status = 'fez'
      union all select 'Álgebra', avg(algebra), 4 from v_desempenho_aluno where aluno_id = ${id} and status = 'fez'
    ) x order by x.o`);
  return { ...a, areas };
}

// ── Chamada ────────────────────────────────────────────────────────────────
export type AulaLinha = { id: number; data: string; nivel: number; disciplinaId: number; disciplina: string; professor: string | null; presentes: number; total: number };

export async function listarAulas(ate: string) {
  await exigirPapel("fazerChamada");
  return linhas<AulaLinha>(sql`
    select a.id, a.data::text as data, a.nivel_id as nivel, a.disciplina_id as "disciplinaId", d.nome as disciplina, d.professor,
           count(p.*) filter (where p.status = 'presente')::int as presentes, count(p.*)::int as total
    from aula a join disciplina d on d.id = a.disciplina_id
    left join presenca p on p.aula_id = a.id
    where a.data <= ${ate}::date + 30 -- inclui as aulas planejadas do próximo mês
    group by a.id, d.nome, d.professor order by a.data desc, a.nivel_id limit 40`);
}

export async function aulaParaChamada(id: number) {
  await exigirPapel("fazerChamada");
  const [aula] = await linhas<{ id: number; data: string; nivel: number; disciplina: string; professor: string | null }>(sql`
    select a.id, a.data::text as data, a.nivel_id as nivel, d.nome as disciplina, d.professor
    from aula a join disciplina d on d.id = a.disciplina_id where a.id = ${id}`);
  if (!aula) return null;
  // Alunos ativos no nível na data da aula (período [inicio, fim) da matrícula).
  const alunos = await linhas<{ id: number; nome: string; status: "presente" | "falta" | "justificada" | null }>(sql`
    select al.id, al.nome, p.status from matricula_nivel m
    join aluno al on al.id = m.aluno_id
    left join presenca p on p.aula_id = ${id} and p.aluno_id = al.id
    where m.nivel_id = ${aula.nivel} and m.inicio <= ${aula.data}::date and (m.fim is null or m.fim > ${aula.data}::date)
      and (al.situacao = 'ativo' or p.status is not null)
    order by al.nome`);
  return { aula, alunos };
}

// ── Notas ──────────────────────────────────────────────────────────────────
export async function listarSimulados() {
  await exigirPapel("lancarNotas");
  return linhas<{ id: number; data: string; nivel: number; lancados: number; media: number | null }>(sql`
    select s.id, s.data::text as data, s.nivel_id as nivel,
           (select count(*)::int from resultado r where r.simulado_id = s.id) as lancados,
           (select avg(nota)::float from v_desempenho_aluno d where d.simulado_id = s.id) as media
    from simulado s order by s.data desc, s.nivel_id limit 30`);
}

export async function simuladoParaNotas(id: number) {
  await exigirPapel("lancarNotas");
  const [simulado] = await linhas<{ id: number; data: string; nivel: number }>(sql`
    select id, data::text as data, nivel_id as nivel from simulado where id = ${id}`);
  if (!simulado) return null;
  const alunos = await linhas<{ id: number; nome: string; status: string | null; pontos: (number | null)[] | null }>(sql`
    select al.id, al.nome, r.status,
           case when r.id is null then null else array[
             (select pontos::float from pontuacao_questao q where q.resultado_id = r.id and q.disciplina_id = 1),
             (select pontos::float from pontuacao_questao q where q.resultado_id = r.id and q.disciplina_id = 2),
             (select pontos::float from pontuacao_questao q where q.resultado_id = r.id and q.disciplina_id = 3),
             (select pontos::float from pontuacao_questao q where q.resultado_id = r.id and q.disciplina_id = 4)] end as pontos
    from matricula_nivel m join aluno al on al.id = m.aluno_id
    left join resultado r on r.simulado_id = ${id} and r.aluno_id = al.id
    where m.nivel_id = ${simulado.nivel} and m.inicio <= ${simulado.data}::date and (m.fim is null or m.fim > ${simulado.data}::date)
      and (al.situacao = 'ativo' or r.id is not null)
    order by al.nome`);
  return { simulado, alunos };
}

// ── Usuários ───────────────────────────────────────────────────────────────
export async function listarUsuarios() {
  await exigirPapel("gerenciarUsuarios");
  return linhas<{ id: string; nome: string; email: string; papel: string; banned: boolean; criado: string }>(sql`
    select id, name as nome, email, role as papel, banned, created_at::date::text as criado
    from "user" order by (role = 'pendente') desc, name`);
}

// ── Histórico (RF20) ───────────────────────────────────────────────────────
export const POR_PAGINA = 20;

export async function listarHistorico(pagina: number) {
  await exigirPapel("gerenciarUsuarios");
  const [{ total }] = await linhas<{ total: number }>(sql`select count(*)::int as total from historico`);
  const itens = await linhas<{ id: number; quando: string; quem: string; tabela: string; registroId: string; acao: string; antes: unknown; depois: unknown }>(sql`
    select h.id, to_char(h.criado_em at time zone 'America/Fortaleza', 'DD/MM/YYYY HH24:MI') as quando, u.name as quem,
           h.tabela, h.registro_id as "registroId", h.acao, h.antes, h.depois
    from historico h join "user" u on u.id = h.user_id
    order by h.criado_em desc, h.id desc limit ${POR_PAGINA} offset ${(pagina - 1) * POR_PAGINA}`);
  return { total, itens };
}
