"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { classeSelect } from "@/components/campo";
import { useAcao } from "@/hooks/use-acao";
import {
  AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { alternarBloqueio, definirPapel, recusarConta } from "@/server/actions/escola";

export function AprovarConta({ userId, nome, email }: { userId: string; nome: string; email: string }) {
  const [papel, setPapel] = useState<"tutor" | "admin">("tutor");
  const { pendente, executar } = useAcao();
  return (
    <div className="flex flex-wrap items-center justify-end gap-2">
      <select aria-label="Papel" value={papel} onChange={(e) => setPapel(e.target.value as "tutor" | "admin")} className={classeSelect + " w-auto"}>
        <option value="tutor">Tutor</option><option value="admin">Administrador</option>
      </select>
      <Button size="sm" disabled={pendente} onClick={() => executar(() => definirPapel(userId, papel))}>Aprovar</Button>
      <RecusarConta userId={userId} nome={nome} email={email} />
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

// Recusar pede confirmação, porque apaga a conta pendente.
function RecusarConta({ userId, nome, email }: { userId: string; nome: string; email: string }) {
  const [aberto, setAberto] = useState(false);
  const { pendente, executar } = useAcao();
  return (
    <AlertDialog open={aberto} onOpenChange={setAberto}>
      <AlertDialogTrigger render={<Button size="sm" variant="destructive" />}>Recusar</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Recusar a conta de {nome}?</AlertDialogTitle>
          <AlertDialogDescription>
            A conta {email} será apagada e não terá acesso ao sistema. Se for um engano, a pessoa pode se cadastrar de novo.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <Button variant="destructive" disabled={pendente} onClick={() => executar(() => recusarConta(userId), () => setAberto(false))}>
            {pendente ? "Recusando…" : "Recusar conta"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
