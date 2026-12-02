import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { NotasGrade } from "@/components/notas/notas-grade";
import { exigirUsuario } from "@/server/sessao";
import { simuladoParaNotas } from "@/server/queries/escola";
import { diaCurto, diaSemana } from "@/lib/datas";
import { pode } from "@/lib/permissoes";

export const metadata: Metadata = { title: "Notas do simulado" };

export default async function NotasSimuladoPage({ params }: PageProps<"/notas/[id]">) {
  const { id } = await params;
  const usuario = await exigirUsuario();
  const dados = await simuladoParaNotas(Number(id));
  if (!dados) notFound();
  const { simulado, alunos } = dados;
  const lancado = alunos.some((a) => a.status);
  return (
    <div className="mx-auto max-w-4xl">
      <p className="mb-1 text-sm text-muted-foreground"><Link href="/notas" className="underline underline-offset-2">Notas</Link> / Simulado</p>
      <h1 className="text-3xl font-semibold">Notas do simulado</h1>
      <p className="mt-1 text-muted-foreground">Nível {simulado.nivel} · {diaSemana(simulado.data).toLowerCase()}, {diaCurto(simulado.data)}</p>
      <p className="mb-5 mt-2 text-sm">Digite os pontos de cada questão, de 0 a 10. A nota aparece sozinha. Se o aluno não fez a prova, toque em <b>Faltou</b>.</p>
      <NotasGrade simuladoId={simulado.id} alunos={alunos} travado={lancado && !pode(usuario.papel, "corrigirNotas")} />
    </div>
  );
}
