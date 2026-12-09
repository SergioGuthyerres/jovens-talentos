import type { Metadata } from "next";
import Link from "next/link";
import { UserSearch } from "lucide-react";
import { Card } from "@/components/ui/card";
import { EstadoVazio } from "@/components/estado-vazio";
import { FiltrosAlunos } from "@/components/alunos/filtros";
import { AcoesAluno } from "@/components/alunos/acoes-aluno";
import { buttonVariants } from "@/components/ui/button";
import { br, hojeISO } from "@/lib/datas";
import { exigirUsuario } from "@/server/sessao";
import { detalheAluno, listarAlunos } from "@/server/queries/escola";
import { abaixoDaMeta, formatarNota, formatarPercentual } from "@/lib/calculos";
import { pode } from "@/lib/permissoes";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Alunos" };

export default async function AlunosPage({ searchParams }: PageProps<"/alunos">) {
  const sp = await searchParams;
  const q = String(sp.q ?? "").toLowerCase(); const filtro = String(sp.filtro ?? "");
  const usuario = await exigirUsuario();
  const todos = await listarAlunos();
  const lista = todos.filter((a) => (filtro === "desligados" ? a.situacao !== "ativo" : a.situacao === "ativo")
    && a.nome.toLowerCase().includes(q)
    && (!filtro || filtro === "desligados" || (filtro === "bolsistas" ? a.bolsista : filtro === "atencao" ? a.atencao : String(a.nivel) === filtro)));
  const idSel = Number(sp.id) || lista[0]?.id;
  const sel = idSel ? await detalheAluno(idSel) : null;
  const params = (id: number) => new URLSearchParams({ ...(q && { q }), ...(filtro && { filtro }), id: String(id) });

  return (
    <>
      <div className="mb-5 flex items-end justify-between gap-3">
        <h1 className="text-3xl font-semibold">Alunos</h1>
        {pode(usuario.papel, "gerenciarAlunos") && <Link href="/alunos/novo" className="font-medium underline underline-offset-2">+ Novo aluno</Link>}
      </div>
      <FiltrosAlunos />
      <div className="grid items-start gap-5 lg:grid-cols-[1.2fr_1fr]">
        <div>
          <Card className="gap-0 py-0">
            {lista.length === 0 ? (
              <EstadoVazio icone={UserSearch} titulo="Nenhum aluno encontrado" texto="Mude a busca ou o filtro para ver outros alunos." />
            ) : (
              <ul className="divide-y">
                {lista.map((a) => (
                  <li key={a.id}>
                    <Link href={`/alunos?${params(a.id)}`} scroll={false} aria-current={a.id === sel?.id ? "true" : undefined}
                      className={cn("flex items-center justify-between gap-3 px-5 py-3 hover:bg-muted/60", a.id === sel?.id && "bg-muted")}>
                      <span>
                        <span className="block font-medium">{a.nome}</span>
                        <span className="text-sm text-muted-foreground">Nível {a.nivel}{a.bolsista && " · bolsista"}</span>
                      </span>
                      <span className={cn("tabular", abaixoDaMeta(a.frequencia) && "font-semibold text-alerta")}>{formatarPercentual(a.frequencia)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <p className="mt-2 text-sm text-muted-foreground">{lista.length} de {todos.filter((a) => a.situacao === "ativo").length} alunos ativos</p>
        </div>

        {sel && (
          <Card className="gap-4 px-5 py-5 lg:sticky lg:top-24">
            <div>
              <h2 className="text-xl font-semibold">{sel.nome}</h2>
              <p className="text-sm text-muted-foreground">Nível {sel.nivel}{sel.bolsista && ` · bolsista${sel.fundacao ? ` (${sel.fundacao})` : ""}`}</p>
            </div>
            {sel.situacao !== "ativo" && (
              <p className="rounded-lg border bg-muted px-3 py-2 text-sm">Desligado em {sel.dataSaida && br(sel.dataSaida)}. Motivo: {sel.motivoSaida}</p>
            )}
            <div className="grid grid-cols-2 gap-3">
              <div className={cn("rounded-lg border p-3", abaixoDaMeta(sel.frequencia) && "border-alerta/30 bg-alerta-fundo text-alerta")}>
                <p className="text-sm">Frequência</p>
                <p className="font-heading text-3xl font-semibold tabular">{formatarPercentual(sel.frequencia)}</p>
                <p className="text-xs opacity-80 tabular">{sel.presencas} de {sel.aulas} aulas</p>
              </div>
              <div className="rounded-lg border p-3">
                <p className="text-sm text-muted-foreground">Média</p>
                <p className="font-heading text-3xl font-semibold tabular">{formatarNota(sel.media)}</p>
                <p className="text-xs text-muted-foreground">nos simulados</p>
              </div>
            </div>
            <Resumo freq={sel.frequencia} bolsista={sel.bolsista} areas={sel.areas} />
            <ul className="grid gap-2 text-sm">
              {sel.areas.map((a) => (
                <li key={a.area} className="grid grid-cols-[9rem_1fr_2.5rem] items-center gap-3">
                  <span>{a.area}</span>
                  <span className="h-2 rounded-full bg-muted"><span className="block h-2 rounded-full bg-primary" style={{ width: `${(a.media ?? 0) * 10}%` }} /></span>
                  <span className="text-right font-medium tabular">{formatarNota(a.media)}</span>
                </li>
              ))}
            </ul>
            <a href={`/api/relatorios/boletim?aluno=${sel.id}`} className={buttonVariants({ size: "lg", className: "h-10" })}>Baixar boletim</a>
            {pode(usuario.papel, "gerenciarAlunos") && <AcoesAluno aluno={sel} hoje={hojeISO()} />}
          </Card>
        )}
      </div>
    </>
  );
}

function Resumo({ freq, bolsista, areas }: { freq: number | null; bolsista: boolean; areas: { area: string; media: number | null }[] }) {
  const com = areas.filter((a) => a.media != null).sort((a, b) => b.media! - a.media!);
  const partes: string[] = [];
  if (abaixoDaMeta(freq)) partes.push(bolsista ? "Está abaixo dos 75% exigidos pela bolsa." : "Está abaixo da meta de 75% de frequência.");
  if (com.length >= 2) partes.push(`Vai melhor em ${com[0].area} e precisa de reforço em ${com.at(-1)!.area}.`);
  return partes.length ? <p className="text-sm">{partes.join(" ")}</p> : null;
}
