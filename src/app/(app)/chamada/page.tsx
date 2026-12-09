import type { Metadata } from "next";
import Link from "next/link";
import { CalendarX } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Cabecalho } from "@/components/cabecalho";
import { EstadoVazio } from "@/components/estado-vazio";
import { NovaAulaForm } from "@/components/chamada/nova-aula-form";
import { AcoesAula } from "@/components/chamada/acoes-aula";
import { listarAulas } from "@/server/queries/escola";
import { diaCurto, diaSemana, hojeISO } from "@/lib/datas";

export const metadata: Metadata = { title: "Chamada" };

export default async function ChamadaPage() {
  const hoje = hojeISO();
  const aulas = await listarAulas(hoje);
  return (
    <>
      <Cabecalho titulo="Chamada" subtitulo="Uma chamada por aula. Aula sem chamada pode ser editada ou excluída." />
      <Card className="mb-6 gap-3 px-5 py-5">
        <h2 className="font-semibold">Nova aula</h2>
        <NovaAulaForm hoje={hoje} />
      </Card>
      <Card className="gap-0 py-0">
        {aulas.length === 0 ? (
          <EstadoVazio icone={CalendarX} titulo="Nenhuma aula criada" texto="Crie a primeira aula no formulário acima. Em seguida você já faz a chamada." />
        ) : (
          <Table className="min-w-[600px]">
            <TableHeader><TableRow><TableHead className="pl-5">Data</TableHead><TableHead>Aula</TableHead><TableHead>Chamada</TableHead><TableHead /></TableRow></TableHeader>
            <TableBody>
              {aulas.map((a) => (
                <TableRow key={a.id}>
                  <TableCell className="pl-5"><span className="font-medium tabular">{diaCurto(a.data)}</span> <span className="text-muted-foreground">{diaSemana(a.data).toLowerCase()}</span></TableCell>
                  <TableCell>Nível {a.nivel} · {a.disciplina}</TableCell>
                  <TableCell>{a.total ? <span className="tabular"><Badge variant="secondary">Feita</Badge> <span className="text-muted-foreground">{a.presentes} de {a.total} presentes</span></span> : <Badge variant="outline">Pendente</Badge>}</TableCell>
                  <TableCell className="pr-5 text-right">
                    <span className="inline-flex items-center justify-end gap-1">
                      {!a.total && <AcoesAula aula={{ id: a.id, nivel: a.nivel, disciplinaId: a.disciplinaId, data: a.data, rotulo: `${a.disciplina} de ${diaCurto(a.data)}` }} />}
                      <Link href={`/chamada/${a.id}`} className={buttonVariants({ size: "sm", variant: a.total ? "outline" : "default" })}>{a.total ? "Corrigir" : "Fazer chamada"}</Link>
                    </span>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>
    </>
  );
}
