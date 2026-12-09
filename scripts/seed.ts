/**
 * Dados iniciais para desenvolvimento e demonstração: usuários de teste e
 * alunos, aulas e simulados FICTÍCIOS. Nunca use dados reais de alunos aqui.
 * Uso: npm run db:seed   (só roda se a tabela de alunos estiver vazia)
 */
import "dotenv/config";
import { and, eq, sql } from "drizzle-orm";
import { auth } from "../src/server/auth";
import { db } from "../src/server/db";
import * as t from "../src/server/db/schema";
import { hojeISO } from "../src/lib/datas";

let semente = 2026;
const rnd = () => ((semente = (semente * 1664525 + 1013904223) % 4294967296) / 4294967296);
const mais = (iso: string, dias: number) => { const d = new Date(`${iso}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + dias); return d.toISOString().slice(0, 10); };
const diaDaSemana = (iso: string) => new Date(`${iso}T00:00:00Z`).getUTCDay();

const NOMES = [
  ["Davi Oliveira", "Felipe Araújo", "Isabela Freitas", "João Pedro Lima", "Maria Clara Rocha", "Rafael Moura", "Sofia Barbosa", "Thiago Mendes"],
  ["Ana Beatriz Sousa", "Beatriz Lopes", "Giovanna Ribeiro", "Laura Pinheiro", "Miguel Castro", "Pedro Henrique Dias", "Lívia Cardoso", "Caio Nogueira"],
  ["Eduarda Martins", "Gabriel Santos", "Heloísa Batista", "Igor Fernandes", "Júlia Campos", "Lucas Teixeira", "Marina Vieira", "Otávio Rezende"],
];
const ANOS = [["6ef", "7ef"], ["8ef", "9ef"], ["1em", "2em", "3em"]] as const;
const PROFESSORES = ["Prof. Marcos", "Prof. Helena", "Prof. Rui", "Prof. Lúcia"]; // fictícios

async function usuario(nome: string, email: string, senha: string, papel: "admin" | "tutor" | "pendente") {
  const [existe] = await db.select().from(t.user).where(eq(t.user.email, email));
  const id = existe?.id ?? (await auth.api.signUpEmail({ body: { name: nome, email, password: senha } })).user.id;
  await db.update(t.user).set({ role: papel, banned: false }).where(eq(t.user.id, id));
  // Conta que já existia: a senha volta a ser a do .env (o hash é feito pelo próprio Better Auth).
  if (existe) {
    const hash = await (await auth.$context).password.hash(senha);
    await db.update(t.account).set({ password: hash }).where(and(eq(t.account.userId, id), eq(t.account.providerId, "credential")));
  }
  return id;
}

async function main() {
  const email = process.env.SEED_ADMIN_EMAIL, senha = process.env.SEED_ADMIN_PASSWORD;
  if (!email || !senha || senha.length < 8) throw new Error("Defina SEED_ADMIN_EMAIL e SEED_ADMIN_PASSWORD (8+ caracteres) no .env");

  const adminId = await usuario("Coordenação", email, senha, "admin");
  await usuario("Tutor de Exemplo", email.replace(/^[^@]+/, "tutor"), senha, "tutor");
  await usuario("Conta Pendente", email.replace(/^[^@]+/, "pendente"), senha, "pendente");
  console.log(`Usuários prontos: ${email} (admin), ${email.replace(/^[^@]+/, "tutor")} (tutor), ${email.replace(/^[^@]+/, "pendente")} (pendente). Senha: a do .env`);

  const [{ n }] = (await db.execute(sql`select count(*)::int as n from aluno`)).rows as { n: number }[];
  if (n > 0) { console.log("Já existem alunos; os dados de exemplo não foram recriados."); return; }

  for (let i = 0; i < 4; i++) await db.update(t.disciplina).set({ professor: PROFESSORES[i] }).where(eq(t.disciplina.id, i + 1));

  const hoje = hojeISO(), inicio = mais(hoje, -70);
  const alunos: { id: number; nivel: number; p: number; h: number }[] = [];
  for (const [ni, nomes] of NOMES.entries()) {
    for (const [i, nome] of nomes.entries()) {
      const bolsista = i % 3 !== 1;
      const [a] = await db.insert(t.aluno).values({ nome, anoEscolar: ANOS[ni][i % ANOS[ni].length], bolsista, fundacao: bolsista ? "FAPEMA" : null }).returning();
      await db.insert(t.matriculaNivel).values({ alunoId: a.id, nivelId: ni + 1, inicio });
      // p: chance de presença · h: habilidade média (pontos por questão)
      const p = ["Ana Beatriz Sousa", "João Pedro Lima", "Gabriel Santos"].includes(nome) ? 0.66 : 0.86 + rnd() * 0.13;
      alunos.push({ id: a.id, nivel: ni + 1, p, h: 4.5 + rnd() * 4 });
    }
  }

  // Aulas às segundas, quartas e sábados; as disciplinas se revezam em cada nível.
  let k = 0;
  for (let d = inicio; d <= hoje; d = mais(d, 1)) {
    if (![1, 3, 6].includes(diaDaSemana(d))) continue;
    for (let nivel = 1; nivel <= 3; nivel++) {
      const disciplinaId = ((k + nivel) % 4) + 1;
      const [a] = await db.insert(t.aula).values({ nivelId: nivel, disciplinaId, data: d, criadoPor: adminId }).returning();
      if (d === hoje && nivel < 3) continue; // aulas de hoje dos níveis 1 e 2 ainda sem chamada
      await db.insert(t.presenca).values(alunos.filter((x) => x.nivel === nivel).map((x) => ({
        aulaId: a.id, alunoId: x.id, status: rnd() < x.p ? ("presente" as const) : ("falta" as const), registradoPor: adminId,
      })));
    }
    k++;
  }

  // Simulados aos domingos; o do último domingo no Nível 1 fica sem notas.
  const domingos: string[] = [];
  for (let d = mais(inicio, 1); d < hoje; d = mais(d, 1)) if (diaDaSemana(d) === 0) domingos.push(d);
  for (const dom of domingos) {
    for (let nivel = 1; nivel <= 3; nivel++) {
      const [s] = await db.insert(t.simulado).values({ nivelId: nivel, data: dom, criadoPor: adminId }).returning();
      if (dom === domingos.at(-1) && nivel === 1) continue;
      for (const x of alunos.filter((y) => y.nivel === nivel)) {
        const recentes = domingos.indexOf(dom) >= domingos.length - 3;
        const faltou = (x === alunos[4] && recentes) || rnd() < 0.05; // Maria Clara Rocha falta aos 2 últimos
        const [r] = await db.insert(t.resultado).values({ simuladoId: s.id, alunoId: x.id, status: faltou ? "nao_fez" : "fez" }).returning();
        if (faltou) continue;
        await db.insert(t.pontuacaoQuestao).values([0, 1, 2, 3].map((q) => ({
          resultadoId: r.id, disciplinaId: q + 1, pontos: Math.max(0, Math.min(10, Math.round(x.h + (q - 1.5) * (x.id % 3 - 1) + (rnd() - 0.5) * 3))),
        })));
      }
    }
  }
  console.log(`Exemplo criado: ${alunos.length} alunos, aulas desde ${inicio} e ${domingos.length} domingos de simulado.`);
}

main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
