"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { classeSelect } from "@/components/campo";
import { useAcao } from "@/hooks/use-acao";
import { alternarBloqueio, definirPapel } from "@/server/actions/escola";

export function AprovarConta({ userId }: { userId: string }) {
  const [papel, setPapel] = useState<"tutor" | "admin">("tutor");
  const { pendente, executar } = useAcao();
  return (
    <div className="flex flex-wrap items-center justify-end gap-2">
      <select aria-label="Papel" value={papel} onChange={(e) => setPapel(e.target.value as "tutor" | "admin")} className={classeSelect + " w-auto"}>
        <option value="tutor">Tutor</option><option value="admin">Administrador</option>
      </select>
      <Button size="sm" disabled={pendente} onClick={() => executar(() => definirPapel(userId, papel))}>Aprovar</Button>
    </div>
  );
}

export function BloqueioConta({ userId, bloqueado }: { userId: string; bloqueado: boolean }) {
  const { pendente, executar } = useAcao();
  return (
    <Button size="sm" variant={bloqueado ? "outline" : "destructive"} disabled={pendente}
      onClick={() => executar(() => alternarBloqueio(userId, !bloqueado))}>
      {bloqueado ? "Reativar" : "Desativar"}
    </Button>
  );
}
