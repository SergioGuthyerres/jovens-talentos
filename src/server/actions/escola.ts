"use server";

import { and, eq, inArray, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "../db";
import { aluno, aula, matriculaNivel, pontuacaoQuestao, presenca, resultado, session, simulado, user } from "../db/schema";
import { registrar } from "../historico";
import { errosDeCampo, type Resultado } from "../resultado";
import { exigirPapel, SemPermissao } from "../sessao";
import { hojeISO } from "@/lib/datas";
import { plural } from "@/lib/calculos";
import {
  alunoSchema, aulaSchema, chamadaSchema, notasSchema, simuladoSchema,
  type AlunoDados, type AulaDados, type NotasDados, type SimuladoDados,
} from "@/lib/validations/escola";

// Cada Server Action: 1) confere papel  2) valida com Zod  3) grava numa transação
// junto com o histórico  4) revalida as páginas afetadas.
async function protegida<T>(fn: () => Promise<T>): Promise<T | Resultado> {
  try {
    return await fn();
  } catch (e) {
    if (e instanceof SemPermissao) return { ok: false, erro: e.message };
    const msg = String((e as { cause?: { constraint?: string } }).cause?.constraint ?? "");
    if (msg === "aula_unica") return { ok: false, erro: "Este nível já tem aula desta disciplina nesta data.", campos: { data: "Já existe aula desta disciplina nesta data." } };
    if (msg === "simulado_unico") return { ok: false, erro: "Este nível já tem simulado nesta data.", campos: { data: "Já existe simulado nesta data." } };
    console.error(e);
    return { ok: false, erro: "Não foi possível salvar. Tente de novo." };
  }
}

export async function criarAluno(dados: AlunoDados): Promise<Resultado> {
  return protegida(async () => {
    const u = await exigirPapel("gerenciarAlunos");
    const v = alunoSchema.safeParse(dados);
    if (!v.success) return errosDeCampo(v.error);
    const { nivelId, fundacao, ...resto } = v.data;
    const id = await db.transaction(async (tx) => {
      const [novo] = await tx.insert(aluno).values({ ...resto, fundacao: resto.bolsista ? fundacao || null : null }).returning();
      await tx.insert(matriculaNivel).values({ alunoId: novo.id, nivelId, inicio: hojeISO() });
      await registrar(tx, { tabela: "aluno", registroId: novo.id, acao: "criar", depois: { ...novo, nivelId }, userId: u.id });
      return novo.id;
    });
    revalidatePath("/alunos");
    return { ok: true as const, mensagem: "Aluno cadastrado.", id };
  });
}

export async function criarAula(dados: AulaDados): Promise<Resultado> {
  return protegida(async () => {
    const u = await exigirPapel("fazerChamada");
    const v = aulaSchema.safeParse(dados);
    if (!v.success) return errosDeCampo(v.error);
    const id = await db.transaction(async (tx) => {
      const [nova] = await tx.insert(aula).values({ ...v.data, criadoPor: u.id }).returning();
      await registrar(tx, { tabela: "aula", registroId: nova.id, acao: "criar", depois: nova, userId: u.id });
      return nova.id;
    });
    revalidatePath("/chamada");
    return { ok: true as const, mensagem: "Aula criada.", id };
  });
}

export async function salvarChamada(dados: { aulaId: number; marcacoes: Record<string, "presente" | "falta"> }): Promise<Resultado> {
  return protegida(async () => {
    const u = await exigirPapel("fazerChamada");
    const v = chamadaSchema.safeParse(dados);
    if (!v.success) return errosDeCampo(v.error);
    const [a] = await db.select().from(aula).where(eq(aula.id, v.data.aulaId));
    if (!a) return { ok: false as const, erro: "Aula não encontrada." };
    // Só alunos ativos do nível na data da aula entram na chamada.
    const doNivel = await db.select({ id: aluno.id }).from(matriculaNivel)
      .innerJoin(aluno, eq(aluno.id, matriculaNivel.alunoId))
      .where(and(eq(matriculaNivel.nivelId, a.nivelId), sql`${matriculaNivel.inicio} <= ${a.data}`,
        sql`(${matriculaNivel.fim} is null or ${matriculaNivel.fim} > ${a.data})`, eq(aluno.situacao, "ativo")));
    const linhas = doNivel.map(({ id }) => ({
      aulaId: a.id, alunoId: id, status: v.data.marcacoes[String(id)] ?? ("falta" as const), registradoPor: u.id,
    }));
    await db.transaction(async (tx) => {
      const antes = await tx.select().from(presenca).where(eq(presenca.aulaId, a.id));
      await tx.insert(presenca).values(linhas).onConflictDoUpdate({
        target: [presenca.aulaId, presenca.alunoId],
        set: { status: sql`excluded.status`, registradoPor: u.id, registradoEm: sql`now()` },
      });
      await registrar(tx, { tabela: "presenca", registroId: a.id, acao: antes.length ? "alterar" : "criar",
        antes: antes.length ? antes.map((p) => [p.alunoId, p.status]) : null, depois: linhas.map((p) => [p.alunoId, p.status]), userId: u.id });
    });
    revalidatePath("/chamada"); revalidatePath("/"); revalidatePath("/alunos");
    const presentes = linhas.filter((l) => l.status === "presente").length;
    return { ok: true as const, mensagem: `Chamada salva: ${plural(presentes, "presente", "presentes")} e ${plural(linhas.length - presentes, "falta", "faltas")}.` };
  });
}

export async function criarSimulado(dados: SimuladoDados): Promise<Resultado> {
  return protegida(async () => {
    const u = await exigirPapel("lancarNotas");
    const v = simuladoSchema.safeParse(dados);
    if (!v.success) return errosDeCampo(v.error);
    const id = await db.transaction(async (tx) => {
      const [novo] = await tx.insert(simulado).values({ ...v.data, criadoPor: u.id }).returning();
      await registrar(tx, { tabela: "simulado", registroId: novo.id, acao: "criar", depois: novo, userId: u.id });
      return novo.id;
    });
    revalidatePath("/notas");
    return { ok: true as const, mensagem: "Simulado criado.", id };
  });
}

export async function salvarNotas(dados: NotasDados): Promise<Resultado> {
  return protegida(async () => {
    const u = await exigirPapel("lancarNotas");
    const v = notasSchema.safeParse(dados);
    if (!v.success) return errosDeCampo(v.error);
    const { simuladoId, linhas } = v.data;
    await db.transaction(async (tx) => {
      const existentes = await tx.select().from(resultado)
        .where(and(eq(resultado.simuladoId, simuladoId), inArray(resultado.alunoId, linhas.map((l) => l.alunoId))));
      // Regra RF13: resultado já lançado só o Administrador corrige.
      if (existentes.length && u.papel !== "admin") throw new SemPermissao();
      for (const l of linhas) {
        const atual = existentes.find((r) => r.alunoId === l.alunoId);
        const status = l.faltou ? ("nao_fez" as const) : ("fez" as const);
        const [r] = atual
          ? await tx.update(resultado).set({ status }).where(eq(resultado.id, atual.id)).returning()
          : await tx.insert(resultado).values({ simuladoId, alunoId: l.alunoId, status }).returning();
        await tx.delete(pontuacaoQuestao).where(eq(pontuacaoQuestao.resultadoId, r.id));
        if (l.pontos) await tx.insert(pontuacaoQuestao).values(l.pontos.map((p, i) => ({ resultadoId: r.id, disciplinaId: i + 1, pontos: p })));
        await registrar(tx, { tabela: "resultado", registroId: r.id, acao: atual ? "alterar" : "criar",
          antes: atual ?? null, depois: { status, pontos: l.pontos }, userId: u.id });
      }
    });
    revalidatePath("/notas"); revalidatePath("/"); revalidatePath("/alunos");
    return { ok: true as const, mensagem: `Notas salvas para ${plural(linhas.length, "aluno", "alunos")}.` };
  });
}

export async function definirPapel(userId: string, papel: "tutor" | "admin"): Promise<Resultado> {
  return protegida(async () => {
    const u = await exigirPapel("gerenciarUsuarios");
    await db.transaction(async (tx) => {
      const [antes] = await tx.select({ role: user.role }).from(user).where(eq(user.id, userId));
      await tx.update(user).set({ role: papel, updatedAt: new Date() }).where(eq(user.id, userId));
      await registrar(tx, { tabela: "user", registroId: userId, acao: "alterar", antes, depois: { role: papel }, userId: u.id });
    });
    revalidatePath("/admin/usuarios");
    return { ok: true as const, mensagem: papel === "admin" ? "Conta aprovada como Administrador." : "Conta aprovada como Tutor." };
  });
}

export async function alternarBloqueio(userId: string, bloquear: boolean): Promise<Resultado> {
  return protegida(async () => {
    const u = await exigirPapel("gerenciarUsuarios");
    if (userId === u.id) return { ok: false as const, erro: "Você não pode desativar a sua própria conta." };
    await db.transaction(async (tx) => {
      await tx.update(user).set({ banned: bloquear, banReason: bloquear ? "Desativado pelo administrador" : null, updatedAt: new Date() }).where(eq(user.id, userId));
      if (bloquear) await tx.delete(session).where(eq(session.userId, userId)); // encerra as sessões abertas
      await registrar(tx, { tabela: "user", registroId: userId, acao: "alterar", depois: { banned: bloquear }, userId: u.id });
    });
    revalidatePath("/admin/usuarios");
    return { ok: true as const, mensagem: bloquear ? "Usuário desativado. As sessões abertas foram encerradas." : "Usuário reativado." };
  });
}
