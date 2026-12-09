import type { Metadata } from "next";
import Link from "next/link";
import { History } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AcessoRestrito, Cabecalho } from "@/components/cabecalho";
import { EstadoVazio } from "@/components/estado-vazio";
import { exigirUsuario } from "@/server/sessao";
import { listarHistorico, POR_PAGINA } from "@/server/queries/escola";
import { pode } from "@/lib/permissoes";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Histórico" };

const TABELA: Record<string, string> = { aluno: "Aluno", aula: "Aula", presenca: "Chamada", simulado: "Simulado", resultado: "Notas", matricula_nivel: "Nível do aluno", user: "Usuário" };
const ACAO: Record<string, string> = { criar: "Criou", alterar: "Alterou", anular: "Anulou", excluir: "Excluiu" };

// Resume o valor guardado em JSON para caber numa célula.
function resumo(v: unknown) {
  if (v == null) return "—";
  const texto = JSON.stringify(v);
  return texto.length > 90 ? `${texto.slice(0, 90)}…` : texto;
}

export default async function HistoricoPage({ searchParams }: PageProps<"/admin/historico">) {
  const eu = await exigirUsuario();
  if (!pode(eu.papel, "gerenciarUsuarios")) return <AcessoRestrito />;
  const pagina = Math.max(1, Number((await searchParams).pagina) || 1);
  const { total, itens } = await listarHistorico(pagina);
  const paginas = Math.max(1, Math.ceil(total / POR_PAGINA));
  const link = (p: number, rotulo: string, ok: boolean) => (
    <Link href={`?pagina=${p}`} aria-disabled={!ok} className={cn(buttonVariants({ variant: "outline", size: "sm" }), !ok && "pointer-events-none opacity-50")}>{rotulo}</Link>
  );
  return (
    <>
      <Cabecalho titulo="Histórico de alterações" subtitulo="Quem criou, alterou ou excluiu o quê, e quando, com o valor anterior." />
      <Card className="gap-0 py-0">
        {itens.length === 0 ? <EstadoVazio icone={History} titulo="Nenhuma alteração registrada" texto="As chamadas, notas e cadastros aparecem aqui assim que forem salvos." /> : (
          <Table className="min-w-[820px]">
            <TableHeader><TableRow><TableHead className="pl-5">Quando</TableHead><TableHead>Quem</TableHead><TableHead>O quê</TableHead><TableHead>Antes</TableHead><TableHead className="pr-5">Depois</TableHead></TableRow></TableHeader>
            <TableBody>
              {itens.map((h) => (
                <TableRow key={h.id} className="align-top">
                  <TableCell className="pl-5 tabular">{h.quando}</TableCell>
                  <TableCell>{h.quem}</TableCell>
                  <TableCell><Badge variant={h.acao === "excluir" ? "destructive" : "secondary"}>{ACAO[h.acao]}</Badge> {TABELA[h.tabela] ?? h.tabela}{" "}
                    <span className={h.alvo ? "font-medium" : "text-muted-foreground"}>{h.alvo ?? "registro removido"}</span></TableCell>
                  <TableCell className="max-w-56 font-mono text-xs whitespace-normal break-all text-muted-foreground">{resumo(h.antes)}</TableCell>
                  <TableCell className="max-w-56 pr-5 font-mono text-xs whitespace-normal break-all">{resumo(h.depois)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>
      <div className="mt-3 flex items-center justify-between gap-3 text-sm text-muted-foreground">
        <span className="tabular">Página {pagina} de {paginas} · {total} registros</span>
        <span className="flex gap-2">{link(pagina - 1, "Anterior", pagina > 1)}{link(pagina + 1, "Próxima", pagina < paginas)}</span>
      </div>
    </>
  );
}
