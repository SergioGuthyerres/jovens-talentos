import type { Metadata } from "next";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Cabecalho } from "@/components/cabecalho";
import { exigirPapel } from "@/server/sessao";

export const metadata: Metadata = { title: "Relatórios" };

const RELATORIOS = [
  ["Listas de frequência (PDF)", "Uma página por aula do período, no modelo da UFMA"],
  ["Resumo da turma (planilha)", "Presenças, faltas e % de cada aluno no período"],
  ["Notas dos simulados", "Pontos de cada questão e nota de cada aluno"],
  ["Boletim individual (PDF)", "Frequência, médias e simulados de um aluno"],
];

// Primeira versão da tela. Os arquivos saem de /api/relatorios/[tipo] na Entrega 4.
export default async function RelatoriosPage() {
  await exigirPapel("verRelatorios");
  return (
    <div className="mx-auto max-w-3xl">
      <Cabecalho titulo="Relatórios" subtitulo="As listas de frequência saem prontas, sem preencher nada à mão." />
      <div className="grid gap-5">
        <section className="grid gap-2">
          <h2 className="font-semibold">1. Turma</h2>
          <div className="flex flex-wrap gap-2">
            {["Nível 1", "Nível 2", "Nível 3", "Todas as turmas"].map((t, i) => (
              <span key={t} className={i === 0 ? "rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground" : "rounded-full border bg-card px-4 py-2 text-sm font-medium"}>{t}</span>
            ))}
          </div>
        </section>
        <section className="grid gap-2">
          <h2 className="font-semibold">2. Período</h2>
          <span className="w-fit rounded-lg border bg-card px-3 py-2 text-sm">Desde o início do ciclo</span>
        </section>
        <section className="grid gap-2">
          <h2 className="font-semibold">3. Baixar</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {RELATORIOS.map(([t, d]) => (
              <Card key={t} className="gap-1 px-4 py-3">
                <p className="flex items-center justify-between gap-2 font-medium">{t} <Badge variant="outline">Em desenvolvimento</Badge></p>
                <p className="text-sm text-muted-foreground">{d}</p>
              </Card>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
