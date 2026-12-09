"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const FILTROS = [["", "Todos"], ["1", "Nível 1"], ["2", "Nível 2"], ["3", "Nível 3"], ["bolsistas", "Bolsistas"], ["atencao", "Precisa de atenção"], ["desligados", "Desligados"]];

// Busca e filtros ficam na URL; a lista é filtrada no servidor.
export function FiltrosAlunos() {
  const router = useRouter(); const caminho = usePathname(); const params = useSearchParams();
  const [carregando, iniciar] = useTransition();
  const filtro = params.get("filtro") ?? "";

  function muda(chave: string, valor: string) {
    const p = new URLSearchParams(params); p.delete("id");
    if (valor) p.set(chave, valor); else p.delete(chave);
    iniciar(() => router.replace(`${caminho}?${p}`, { scroll: false }));
  }

  return (
    <div className={cn("mb-5 grid gap-3", carregando && "opacity-70")}>
      <Input type="search" placeholder="Buscar pelo nome" aria-label="Buscar pelo nome" defaultValue={params.get("q") ?? ""}
        onChange={(e) => muda("q", e.target.value)} className="h-11 bg-card text-base" />
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar alunos">
        {FILTROS.map(([v, rotulo]) => (
          <button key={v} type="button" aria-pressed={filtro === v} onClick={() => muda("filtro", v)}
            className={cn("h-9 rounded-full border bg-card px-4 text-sm font-medium transition-colors hover:bg-muted",
              filtro === v && "border-primary bg-primary text-primary-foreground hover:bg-primary")}>
            {rotulo}
          </button>
        ))}
      </div>
    </div>
  );
}
