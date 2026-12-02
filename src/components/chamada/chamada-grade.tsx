"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Monitor } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { useAcao } from "@/hooks/use-acao";
import { salvarChamada } from "@/server/actions/escola";
import { plural } from "@/lib/calculos";

type Marca = "presente" | "falta";
type Aluno = { id: number; nome: string; status: string | null };

// Client Component: precisa de estado (as marcações) e de eventos (colar o print).
export function ChamadaGrade({ aulaId, alunos }: { aulaId: number; alunos: Aluno[] }) {
  const router = useRouter();
  const [marcas, setMarcas] = useState<Record<string, Marca>>(() =>
    Object.fromEntries(alunos.filter((a) => a.status === "presente" || a.status === "falta").map((a) => [a.id, a.status as Marca])));
  const [print, setPrint] = useState<string | null>(null);
  const { pendente, executar } = useAcao();

  const presentes = Object.values(marcas).filter((m) => m === "presente").length;
  const faltas = Object.values(marcas).filter((m) => m === "falta").length;
  const semMarcar = alunos.length - presentes - faltas;

  function lerImagem(f?: File | null) {
    if (f && f.type.startsWith("image/")) setPrint(URL.createObjectURL(f));
  }

  return (
    <div className="grid gap-5">
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <section className="grid gap-2">
          <h2 className="font-semibold">1. Cole o print do Meet</h2>
          <label tabIndex={0}
            onPaste={(e) => lerImagem(e.clipboardData.files[0])}
            className="grid min-h-64 cursor-pointer place-items-center overflow-hidden rounded-xl border-2 border-dashed border-input bg-card p-4 text-center focus-visible:border-ring focus-visible:outline-none">
            {print ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={print} alt="Print da aula no Meet" className="max-h-[480px] w-full rounded-lg object-contain" />
            ) : (
              <span className="grid justify-items-center gap-1">
                <Monitor className="mb-2 size-6 text-muted-foreground" aria-hidden />
                <span className="font-medium">Aperte Ctrl+V para colar o print</span>
                <span className="text-sm text-muted-foreground">ou clique aqui para escolher a imagem</span>
              </span>
            )}
            <input type="file" accept="image/*" className="sr-only" onChange={(e) => lerImagem(e.target.files?.[0])} />
          </label>
          <p className="text-sm text-muted-foreground">O print fica só na sua tela, para conferir. Ele não é enviado.</p>
        </section>

        <section className="grid gap-2">
          <h2 className="font-semibold">2. Marque quem está no print</h2>
          <Card className="gap-0 py-0">
            <ul className="divide-y">
              {alunos.map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-3 px-4 py-2">
                  <span className="min-w-0 truncate font-medium">{a.nome}</span>
                  <span className="flex shrink-0 gap-1.5" role="group" aria-label={`Presença de ${a.nome}`}>
                    {(["presente", "falta"] as const).map((m) => {
                      const ativo = marcas[a.id] === m;
                      return (
                        <button key={m} type="button" aria-pressed={ativo}
                          onClick={() => setMarcas((x) => ({ ...x, [a.id]: m }))}
                          className={cn("h-10 rounded-lg border px-3 text-sm font-medium transition-colors",
                            !ativo && "bg-background hover:bg-muted",
                            ativo && m === "presente" && "border-sucesso bg-sucesso text-white",
                            ativo && m === "falta" && "border-destructive bg-destructive text-white")}>
                          {m === "presente" ? "P · Presente" : "F · Faltou"}
                        </button>
                      );
                    })}
                  </span>
                </li>
              ))}
            </ul>
          </Card>
        </section>
      </div>

      <Card className="sticky bottom-3 flex-row flex-wrap items-center gap-3 px-5 py-4 shadow-lg">
        <div className="flex-1">
          <p className="font-semibold tabular">{plural(presentes, "presente", "presentes")} · {plural(faltas, "falta", "faltas")}</p>
          <p className="text-sm text-muted-foreground">{semMarcar} sem marcar. Quem ficar sem marcar será salvo como falta.</p>
        </div>
        <Button size="lg" variant="outline" onClick={() => setMarcas(Object.fromEntries(alunos.map((a) => [a.id, "presente"])))}>Todos presentes</Button>
        <Button size="lg" disabled={pendente} onClick={() => executar(() => salvarChamada({ aulaId, marcacoes: marcas }), () => router.refresh())}>
          {pendente ? "Salvando…" : "Salvar chamada"}
        </Button>
      </Card>
    </div>
  );
}
