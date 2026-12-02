import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChamadaGrade } from "@/components/chamada/chamada-grade";
import { aulaParaChamada } from "@/server/queries/escola";
import { diaCurto, diaSemana } from "@/lib/datas";

export const metadata: Metadata = { title: "Chamada" };

export default async function ChamadaAulaPage({ params }: PageProps<"/chamada/[id]">) {
  const { id } = await params;
  const dados = await aulaParaChamada(Number(id));
  if (!dados) notFound();
  const { aula, alunos } = dados;
  const feita = alunos.some((a) => a.status);
  return (
    <>
      <p className="mb-1 text-sm text-muted-foreground"><Link href="/chamada" className="underline underline-offset-2">Chamada</Link> / Nível {aula.nivel}</p>
      <h1 className="text-3xl font-semibold">Chamada · Nível {aula.nivel} · {aula.disciplina}</h1>
      <p className="mb-6 mt-1 text-muted-foreground">
        {diaSemana(aula.data)}, {diaCurto(aula.data)} · 18h30{aula.professor && ` · ${aula.professor}`} · aula no Meet
        {feita && " · chamada já feita, você pode corrigir"}
      </p>
      <ChamadaGrade aulaId={aula.id} alunos={alunos} />
    </>
  );
}
