"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import type { Resultado } from "@/server/resultado";

// Chama uma Server Action mostrando carregamento e o toast de sucesso ou erro.
export function useAcao() {
  const [pendente, iniciar] = useTransition();
  function executar(acao: () => Promise<Resultado | void>, aoConcluir?: (r: Extract<Resultado, { ok: true }>) => void,
    aoFalhar?: (r: Extract<Resultado, { ok: false }>) => void) {
    iniciar(async () => {
      const r = await acao();
      if (!r) return; // a ação redirecionou
      if (r.ok) { toast.success(r.mensagem); aoConcluir?.(r); }
      else { toast.error(r.erro); aoFalhar?.(r); }
    });
  }
  return { pendente, executar };
}
