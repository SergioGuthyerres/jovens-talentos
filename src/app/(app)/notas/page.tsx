import type { Metadata } from "next";
import Link from "next/link";
import { ClipboardList } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Cabecalho } from "@/components/cabecalho";
import { EstadoVazio } from "@/components/estado-vazio";
import { NovoSimuladoForm } from "@/components/notas/novo-simulado-form";
import { AcoesSimulado } from "@/components/notas/acoes-simulado";
import { listarSimulados } from "@/server/queries/escola";
import { diaCurto, hojeISO } from "@/lib/datas";
import { formatarNota } from "@/lib/calculos";

export const metadata: Metadata = { title: "Notas" };

function proximoDomingo(hoje: string) {
  const d = new Date(`${hoje}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + ((7 - d.getUTCDay()) % 7));
  return d.toISOString().slice(0, 10);
}

export default async function NotasPage() {
  const simulados = await listarSimulados();
  return (
    <>
      <Cabecalho titulo="Notas" subtitulo="Um simulado por nível aos domingos, com 4 questões de 0 a 10." />
      <Card className="mb-6 gap-3 px-5 py-5">
        <h2 className="font-semibold">Novo simulado</h2>
        <NovoSimuladoForm domingo={proximoDomingo(hojeISO())} />
      </Card>
      <Card className="gap-0 py-0">
        {simulados.length === 0 ? (
          <EstadoVazio icone={ClipboardList} titulo="Nenhum simulado criado" texto="Crie o simulado do nível no formulário acima para lançar as notas." />
        ) : (
          <Table className="min-w-[600px]">
            <TableHeader><TableRow><TableHead className="pl-5">Data</TableHead><TableHead>Nível</TableHead><TableHead>Notas</TableHead><TableHead className="text-right">Média</TableHead><TableHead /></TableRow></TableHeader>
            <TableBody>
              {simulados.map((s) => (
                <TableRow key={s.id}>
                  <TableCell className="pl-5 font-medium tabular">{diaCurto(s.data)}</TableCell>
                  <TableCell>Nível {s.nivel}</TableCell>
                  <TableCell>{s.lancados ? <span><Badge variant="secondary">Lançadas</Badge> <span className="text-muted-foreground">{s.lancados} alunos</span></span> : <Badge variant="outline">Faltam as notas</Badge>}</TableCell>
                  <TableCell className="text-right font-medium tabular">{formatarNota(s.media)}</TableCell>
                  <TableCell className="pr-5 text-right">
                    <span className="inline-flex items-center justify-end gap-1">
                      {!s.lancados && <AcoesSimulado simulado={{ id: s.id, nivel: s.nivel, data: s.data, rotulo: diaCurto(s.data) }} />}
                      <Link href={`/notas/${s.id}`} className={buttonVariants({ size: "sm", variant: s.lancados ? "outline" : "default" })}>{s.lancados ? "Ver notas" : "Lançar notas"}</Link>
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
