import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { SemPermissao } from "@/server/sessao";
import { boletim, listaFrequencia, notasPeriodo, resumoTurma } from "@/server/queries/relatorios";
import { planilha } from "@/server/relatorios/planilhas";
import { pdfBoletim, pdfListaFrequencia, type AulaLista } from "@/server/relatorios/pdfs";
import { hojeISO } from "@/lib/datas";

// Route Handler dos arquivos: /api/relatorios/lista-frequencia | resumo-turma | notas | boletim
// As consultas chamadas aqui conferem a sessão e o papel (exigirPapel), como as páginas.
const filtroSchema = z.object({
  nivel: z.enum(["1", "2", "3", "todos"]).default("todos"),
  de: z.iso.date().default("2000-01-01"),
  ate: z.iso.date().default(() => hojeISO()),
});

const arquivo = (corpo: Buffer, nome: string, tipo: "pdf" | "xlsx") =>
  new NextResponse(new Uint8Array(corpo), {
    headers: {
      "Content-Type": tipo === "pdf" ? "application/pdf" : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${nome}.${tipo}"`,
      "Cache-Control": "no-store",
    },
  });

export async function GET(req: NextRequest, ctx: RouteContext<"/api/relatorios/[tipo]">) {
  const { tipo } = await ctx.params;
  const q = Object.fromEntries(req.nextUrl.searchParams);
  const hoje = hojeISO();
  try {
    if (tipo === "boletim") {
      const id = Number(q.aluno);
      const b = Number.isInteger(id) ? await boletim(id) : null;
      if (!b) return NextResponse.json({ erro: "Aluno não encontrado." }, { status: 404 });
      return arquivo(await pdfBoletim(b, hoje), `boletim-${b.aluno.nome.toLowerCase().replace(/\s+/g, "-")}`, "pdf");
    }
    const v = filtroSchema.safeParse(q);
    if (!v.success) return NextResponse.json({ erro: "Filtro inválido." }, { status: 400 });
    const f = { nivel: v.data.nivel === "todos" ? null : Number(v.data.nivel), de: v.data.de, ate: v.data.ate };
    const sufixo = `${f.nivel ? `nivel-${f.nivel}` : "todos-os-niveis"}-${f.de === "2000-01-01" ? "ciclo" : f.de}-a-${f.ate}`;

    if (tipo === "lista-frequencia") {
      const l = await listaFrequencia(f);
      const aulas = new Map<number, AulaLista>();
      for (const r of l) {
        if (!aulas.has(r.aulaId)) aulas.set(r.aulaId, { data: r.data, nivel: r.nivel, disciplina: r.disciplina, professor: r.professor, alunos: [] });
        aulas.get(r.aulaId)!.alunos.push({ nome: r.aluno, bolsista: r.bolsista, fundacao: r.fundacao, status: r.status });
      }
      if (!aulas.size) return NextResponse.json({ erro: "Nenhuma aula com chamada no período." }, { status: 404 });
      return arquivo(await pdfListaFrequencia([...aulas.values()], hoje), `listas-de-frequencia-${sufixo}`, "pdf");
    }
    if (tipo === "resumo-turma") {
      const r = await resumoTurma(f);
      return arquivo(await planilha("Frequência", `Resumo da turma · ${f.nivel ? `Nível ${f.nivel}` : "todos os níveis"}`, [
        { titulo: "Nível", chave: "nivel", largura: 8 }, { titulo: "Aluno", chave: "aluno", largura: 32 },
        { titulo: "Vínculo", chave: "vinculo", largura: 12 }, { titulo: "Fundação", chave: "fundacao", largura: 12 },
        { titulo: "Presenças", chave: "presencas", largura: 11 }, { titulo: "Faltas", chave: "faltas", largura: 9 },
        { titulo: "Aulas", chave: "aulas", largura: 9 }, { titulo: "Frequência", chave: "taxa", largura: 12, formato: "0%" },
        { titulo: "Abaixo de 75%", chave: "alerta", largura: 14 },
      ], r.map((x) => ({ ...x, vinculo: x.bolsista ? "Bolsista" : "Voluntário", alerta: x.taxa != null && x.taxa < 0.75 ? "Sim" : "" }))), `resumo-da-turma-${sufixo}`, "xlsx");
    }
    if (tipo === "notas") {
      const r = await notasPeriodo(f);
      return arquivo(await planilha("Notas", `Notas dos simulados · ${f.nivel ? `Nível ${f.nivel}` : "todos os níveis"}`, [
        { titulo: "Data", chave: "data", largura: 12 }, { titulo: "Nível", chave: "nivel", largura: 8 }, { titulo: "Aluno", chave: "aluno", largura: 32 },
        { titulo: "Geometria", chave: "geometria" }, { titulo: "Teoria dos Números", chave: "teoriaNumeros", largura: 18 },
        { titulo: "Combinatória", chave: "combinatoria" }, { titulo: "Álgebra", chave: "algebra" },
        { titulo: "Total (0 a 40)", chave: "total" }, { titulo: "Nota", chave: "nota", formato: "0.0" }, { titulo: "Situação", chave: "situacao" },
      ], r.map((x) => ({ ...x, data: x.data.split("-").reverse().join("/"), situacao: x.status === "nao_fez" ? "Faltou" : "Fez" }))), `notas-${sufixo}`, "xlsx");
    }
    return NextResponse.json({ erro: "Relatório inexistente." }, { status: 404 });
  } catch (e) {
    if (e instanceof SemPermissao) return NextResponse.json({ erro: e.message }, { status: 403 });
    throw e;
  }
}
