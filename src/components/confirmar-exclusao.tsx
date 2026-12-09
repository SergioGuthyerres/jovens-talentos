"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import {
  AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { useAcao } from "@/hooks/use-acao";
import type { Resultado } from "@/server/resultado";

// Confirmação antes de uma exclusão de verdade (aula ou simulado sem lançamentos).
export function ConfirmarExclusao({ titulo, texto, rotulo, acao }: {
  titulo: string; texto: string; rotulo: string; acao: () => Promise<Resultado>;
}) {
  const [aberto, setAberto] = useState(false);
  const { pendente, executar } = useAcao();
  return (
    <AlertDialog open={aberto} onOpenChange={setAberto}>
      <AlertDialogTrigger render={<Button size="icon-sm" variant="ghost" aria-label={rotulo} />}>
        <Trash2 />
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{titulo}</AlertDialogTitle>
          <AlertDialogDescription>{texto}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <Button variant="destructive" disabled={pendente} onClick={() => executar(acao, () => setAberto(false))}>
            {pendente ? "Excluindo…" : rotulo}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
