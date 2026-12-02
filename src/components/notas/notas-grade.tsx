"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { useAcao } from "@/hooks/use-acao";
import { salvarNotas } from "@/server/actions/escola";
import { formatarNota, nota } from "@/lib/calculos";

const AREAS = ["Geometria", "Teoria dos Números", "Combinatória", "Álgebra"];
type Aluno = { id: number; nome: string; status: string | null; pontos: (number | null)[] | null };
type Linha = { faltou: boolean; pontos: string[] };

const valor = (s: string) => (s.trim() === "" ? null : Number(s.replace(",", ".")));
const invalido = (s: string) => { const v = valor(s); return v !== null && (Number.isNaN(v) || v < 0 || v > 10); };

// Client Component: a nota aparece enquanto se digita (total ÷ 4, uma casa decimal).
export function NotasGrade({ simuladoId, alunos, travado }: { simuladoId: number; alunos: Aluno[]; travado: boolean }) {
  const router = useRouter();
  const { pendente, executar } = useAcao();
  const [linhas, setLinhas] = useState<Record<number, Linha>>(() => Object.fromEntries(alunos.map((a) => [a.id, {
    faltou: a.status === "nao_fez", pontos: (a.pontos ?? [null, null, null, null]).map((p) => (p == null ? "" : String(p).replace(".", ","))),
  }])));

  const muda = (id: number, f: (l: Linha) => Linha) => setLinhas((x) => ({ ...x, [id]: f(x[id]) }));
  const notaDe = (l: Linha) => {
    if (l.faltou) return 0;
    const v = l.pontos.map(valor);
    return v.some((p) => p === null || Number.isNaN(p) || p < 0 || p > 10) ? null : nota(v as number[]);
  };
  const completas = alunos.filter((a) => notaDe(linhas[a.id]) !== null);

  function salvar() {
    executar(() => salvarNotas({
      simuladoId,
      linhas: completas.map((a) => {
        const l = linhas[a.id];
        return { alunoId: a.id, faltou: l.faltou, pontos: l.faltou ? null : (l.pontos.map(valor) as [number, number, number, number]) };
      }),
    }), () => router.refresh());
  }

  return (
    <div className="grid gap-4">
      {travado && (
        <Card className="flex-row items-center gap-3 px-5 py-3 text-sm">
          <Lock className="size-4 shrink-0" aria-hidden /> As notas deste simulado já foram lançadas. Só o Administrador pode corrigir.
        </Card>
      )}
      <Card className="gap-0 overflow-x-auto py-0">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="bg-muted/60 text-left text-muted-foreground">
            <tr>
              <th className="px-4 py-2.5 font-medium">Aluno</th>
              {AREAS.map((a) => <th key={a} className="px-2 py-2.5 font-medium">{a}</th>)}
              <th className="px-4 py-2.5 text-right font-medium">Nota</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {alunos.map((a) => {
              const l = linhas[a.id]; const n = notaDe(l);
              return (
                <tr key={a.id}>
                  <td className="px-4 py-2.5">
                    <p className="font-medium">{a.nome}</p>
                    <button type="button" disabled={travado} onClick={() => muda(a.id, (x) => ({ ...x, faltou: !x.faltou }))}
                      className={cn("mt-0.5 rounded px-1 text-xs underline underline-offset-2 disabled:no-underline",
                        l.faltou ? "bg-destructive/10 font-medium text-destructive" : "text-muted-foreground")}>
                      {l.faltou ? "Faltou · desfazer" : "Faltou"}
                    </button>
                  </td>
                  {l.faltou ? (
                    <td colSpan={4} className="px-2 text-destructive">Não fez a prova. Fica com nota zero.</td>
                  ) : l.pontos.map((p, k) => (
                    <td key={k} className="px-2 py-2.5">
                      <input inputMode="decimal" value={p} disabled={travado} aria-label={`${AREAS[k]} de ${a.nome}`} aria-invalid={invalido(p)}
                        onChange={(e) => muda(a.id, (x) => ({ ...x, pontos: x.pontos.map((q, i) => (i === k ? e.target.value : q)) }))}
                        className="h-10 w-16 rounded-lg border border-input bg-background px-2.5 tabular outline-none focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:bg-destructive/5 disabled:bg-muted" />
                    </td>
                  ))}
                  <td className="px-4 text-right font-heading text-lg font-semibold tabular">{formatarNota(n)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground tabular">{completas.length} de {alunos.length} com nota. Pontos de 0 a 10 em cada questão.</p>
        {!travado && <Button size="lg" disabled={pendente || completas.length === 0} onClick={salvar}>{pendente ? "Salvando…" : "Salvar notas"}</Button>}
      </div>
    </div>
  );
}
