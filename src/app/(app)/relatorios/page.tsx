import type { Metadata } from "next";
import Link from "next/link";
import { Download } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Cabecalho } from "@/components/cabecalho";
import { listaFrequencia, resumoTurma } from "@/server/queries/relatorios";
import { br, hojeISO } from "@/lib/datas";
import { formatarPercentual } from "@/lib/calculos";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Relatórios" };

const TURMAS = [["1", "Nível 1"], ["2", "Nível 2"], ["3", "Nível 3"], ["todos", "Todas as turmas"]];

function periodos(hoje: string) {
  const [a, m] = hoje.split("-").map(Number);
  const ini = (ano: number, mes: number) => `${ano}-${String(mes).padStart(2, "0")}-01`;
  const fimMesPassado = new Date(Date.UTC(a, m - 1, 0)).toISOString().slice(0, 10);
  const trinta = new Date(Date.UTC(a, m - 1, Number(hoje.slice(8)) - 29)).toISOString().slice(0, 10);
  return {
    ciclo: { rotulo: "Desde o início do ciclo", de: "2000-01-01", ate: hoje },
    mes: { rotulo: "Este mês", de: ini(a, m), ate: hoje },
    "mes-passado": { rotulo: "Mês passado", de: ini(m === 1 ? a - 1 : a, m === 1 ? 12 : m - 1), ate: fimMesPassado },
    "30-dias": { rotulo: "Últimos 30 dias", de: trinta, ate: hoje },
  } as const;
}

// Server Component: turma e período ficam na URL, os arquivos saem do Route Handler.
export default async function RelatoriosPage({ searchParams }: PageProps<"/relatorios">) {
  const sp = await searchParams;
  const turma = TURMAS.some(([v]) => v === sp.turma) ? String(sp.turma) : "1";
  const P = periodos(hojeISO());
  const chave = (String(sp.periodo) in P ? String(sp.periodo) : "ciclo") as keyof typeof P;
  const { de, ate } = P[chave];
  const filtro = { nivel: turma === "todos" ? null : Number(turma), de, ate };
  const [lista, resumo] = await Promise.all([listaFrequencia(filtro), resumoTurma(filtro)]);
  const ultima = lista.length ? lista.filter((l) => l.aulaId === lista.at(-1)!.aulaId) : [];
  const qs = (mudar: Record<string, string>) => new URLSearchParams({ turma, periodo: chave, ...mudar }).toString();
  const arq = new URLSearchParams({ nivel: turma, de, ate }).toString();
  const aulas = new Set(lista.map((l) => l.aulaId)).size;
  const baixo = resumo.filter((r) => r.bolsista && r.taxa != null && r.taxa < 0.75);

  const chip = (ativo: boolean) => cn("rounded-full border bg-card px-4 py-2 text-sm font-medium hover:bg-muted", ativo && "border-primary bg-primary text-primary-foreground hover:bg-primary");
  const ARQUIVOS = [
    { href: `/api/relatorios/lista-frequencia?${arq}`, t: "Listas de frequência (PDF)", d: `Uma página por aula do período, no modelo da UFMA · ${aulas} ${aulas === 1 ? "aula" : "aulas"}`, destaque: true },
    { href: `/api/relatorios/resumo-turma?${arq}`, t: "Resumo da turma (planilha)", d: "Presenças, faltas e % de cada aluno no período" },
    { href: `/api/relatorios/notas?${arq}`, t: "Notas dos simulados (planilha)", d: "Pontos de cada questão e nota de cada aluno" },
  ];

  return (
    <div className="mx-auto max-w-3xl">
      <Cabecalho titulo="Relatórios" subtitulo="As listas de frequência saem prontas, sem preencher nada à mão." />
      <div className="grid gap-6">
        <section className="grid gap-2">
          <h2 className="font-semibold">1. Turma</h2>
          <div className="flex flex-wrap gap-2">{TURMAS.map(([v, r]) => <Link key={v} href={`?${qs({ turma: v })}`} scroll={false} aria-current={turma === v || undefined} className={chip(turma === v)}>{r}</Link>)}</div>
        </section>
        <section className="grid gap-2">
          <h2 className="font-semibold">2. Período</h2>
          <div className="flex flex-wrap gap-2">{Object.entries(P).map(([k, p]) => <Link key={k} href={`?${qs({ periodo: k })}`} scroll={false} aria-current={chave === k || undefined} className={chip(chave === k)}>{p.rotulo}</Link>)}</div>
        </section>
        <section className="grid gap-2">
          <h2 className="font-semibold">3. Baixar</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {ARQUIVOS.map((a) => (
              <a key={a.t} href={a.href} className={cn("flex items-start justify-between gap-3 rounded-xl border bg-card px-4 py-3 hover:bg-muted", a.destaque && "border-primary bg-primary text-primary-foreground hover:bg-primary/90 sm:col-span-2")}>
                <span><span className="block font-medium">{a.t}</span><span className={cn("text-sm", a.destaque ? "text-primary-foreground/75" : "text-muted-foreground")}>{a.d}</span></span>
                <Download className="mt-1 size-4 shrink-0" aria-hidden />
              </a>
            ))}
          </div>
          <p className="text-sm text-muted-foreground">O boletim individual em PDF fica na ficha de cada aluno, em Alunos.</p>
        </section>

        {baixo.length > 0 && (
          <Card className="gap-2 px-5 py-4">
            <h2 className="font-semibold">Bolsistas abaixo de 75% no período</h2>
            <ul className="grid gap-1 text-sm">{baixo.map((b) => <li key={b.aluno}>{b.aluno} · Nível {b.nivel} · <span className="font-semibold text-alerta">{formatarPercentual(b.taxa)}</span> ({b.presencas} de {b.aulas} aulas)</li>)}</ul>
          </Card>
        )}

        <Card className="gap-3 px-5 py-4">
          <h2 className="font-semibold">A lista sai no modelo oficial, já preenchida</h2>
          {ultima.length === 0 ? <p className="text-sm text-muted-foreground">Nenhuma aula com chamada nesta turma e neste período.</p> : (
            <div className="overflow-x-auto rounded-lg border bg-white p-4 text-[13px] text-neutral-900">
              <p className="text-center font-bold">LISTA DE FREQUÊNCIA</p>
              <p className="mb-3 text-center text-xs font-bold">PROGRAMA JOVENS TALENTOS DO MARANHÃO | NÍVEL {ultima[0].nivel}</p>
              <div className="mb-2 flex flex-wrap justify-between gap-2 text-xs"><span>Data: {br(ultima[0].data)}</span><span>Área: {ultima[0].disciplina}</span><span>Responsável: {ultima[0].professor ?? "—"}</span></div>
              <table className="w-full min-w-[480px] text-xs">
                <thead><tr className="bg-[#7a1f3d] text-white">{["Nº", "Estudante", "Vínculo", "Fundação", "P/F"].map((h) => <th key={h} className="px-2 py-1.5 text-left font-semibold">{h}</th>)}</tr></thead>
                <tbody>{ultima.slice(0, 5).map((l, i) => (
                  <tr key={l.aluno} className="border-b"><td className="px-2 py-1">{i + 1}</td><td className="px-2 py-1">{l.aluno}</td><td className="px-2 py-1">{l.bolsista ? "Bolsista" : "Voluntário"}</td><td className="px-2 py-1">{l.bolsista ? l.fundacao : "Não se aplica"}</td><td className="px-2 py-1">{l.status === "presente" ? "P" : "F"}</td></tr>
                ))}</tbody>
              </table>
              <p className="mt-2 text-xs text-neutral-500">Prévia da última aula do período, com {Math.min(5, ultima.length)} de {ultima.length} alunos.</p>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
