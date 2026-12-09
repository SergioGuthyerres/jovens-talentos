"use client";

import { useState } from "react";
import { Pencil } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Campo, classeSelect } from "@/components/campo";
import { ConfirmarExclusao } from "@/components/confirmar-exclusao";
import { useAcao } from "@/hooks/use-acao";
import { editarSimulado, excluirSimulado } from "@/server/actions/escola";
import { simuladoSchema, type SimuladoDados } from "@/lib/validations/escola";

export function AcoesSimulado({ simulado }: { simulado: { id: number; nivel: number; data: string; rotulo: string } }) {
  const [aberto, setAberto] = useState(false);
  const { register, handleSubmit, setError, formState: { errors } } = useForm<z.input<typeof simuladoSchema>, unknown, SimuladoDados>({
    resolver: zodResolver(simuladoSchema), defaultValues: { nivelId: simulado.nivel, data: simulado.data },
  });
  const { pendente, executar } = useAcao();
  return (
    <span className="inline-flex">
      <Dialog open={aberto} onOpenChange={setAberto}>
        <DialogTrigger render={<Button size="icon-sm" variant="ghost" aria-label={`Editar simulado de ${simulado.rotulo}`} />}><Pencil /></DialogTrigger>
        <DialogContent>
          <form noValidate className="grid gap-4" onSubmit={handleSubmit((d) => executar(() => editarSimulado(simulado.id, d), () => setAberto(false),
            (r) => Object.entries(r.campos ?? {}).forEach(([k, m]) => setError(k as keyof SimuladoDados, { message: m }))))}>
            <DialogHeader><DialogTitle>Editar simulado</DialogTitle></DialogHeader>
            <Campo id={`sn${simulado.id}`} rotulo="Nível" erro={errors.nivelId?.message}>
              <select id={`sn${simulado.id}`} className={classeSelect} {...register("nivelId")}>{[1, 2, 3].map((n) => <option key={n} value={n}>Nível {n}</option>)}</select>
            </Campo>
            <Campo id={`sd${simulado.id}`} rotulo="Data da prova" erro={errors.data?.message}>
              <Input id={`sd${simulado.id}`} type="date" aria-invalid={!!errors.data} {...register("data")} />
            </Campo>
            <DialogFooter><Button type="submit" disabled={pendente}>{pendente ? "Salvando…" : "Salvar simulado"}</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      <ConfirmarExclusao rotulo="Excluir simulado" titulo={`Excluir o simulado de ${simulado.rotulo}?`}
        texto="O simulado ainda não tem notas lançadas." acao={() => excluirSimulado(simulado.id)} />
    </span>
  );
}
