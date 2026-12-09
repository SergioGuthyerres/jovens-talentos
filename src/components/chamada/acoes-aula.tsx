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
import { editarAula, excluirAula } from "@/server/actions/escola";
import { aulaSchema, type AulaDados } from "@/lib/validations/escola";
import { DISCIPLINAS } from "./nova-aula-form";

type Aula = { id: number; nivel: number; disciplinaId: number; data: string; rotulo: string };

// Editar e excluir só aparecem para aula sem chamada; o servidor confere de novo.
export function AcoesAula({ aula }: { aula: Aula }) {
  const [aberto, setAberto] = useState(false);
  const { register, handleSubmit, setError, formState: { errors } } = useForm<z.input<typeof aulaSchema>, unknown, AulaDados>({
    resolver: zodResolver(aulaSchema), defaultValues: { nivelId: aula.nivel, disciplinaId: aula.disciplinaId, data: aula.data },
  });
  const { pendente, executar } = useAcao();
  return (
    <span className="inline-flex">
      <Dialog open={aberto} onOpenChange={setAberto}>
        <DialogTrigger render={<Button size="icon-sm" variant="ghost" aria-label={`Editar ${aula.rotulo}`} />}><Pencil /></DialogTrigger>
        <DialogContent>
          <form noValidate className="grid gap-4" onSubmit={handleSubmit((d) => executar(() => editarAula(aula.id, d), () => setAberto(false),
            (r) => Object.entries(r.campos ?? {}).forEach(([k, m]) => setError(k as keyof AulaDados, { message: m }))))}>
            <DialogHeader><DialogTitle>Editar aula</DialogTitle></DialogHeader>
            <Campo id={`n${aula.id}`} rotulo="Nível" erro={errors.nivelId?.message}>
              <select id={`n${aula.id}`} className={classeSelect} {...register("nivelId")}>{[1, 2, 3].map((n) => <option key={n} value={n}>Nível {n}</option>)}</select>
            </Campo>
            <Campo id={`d${aula.id}`} rotulo="Disciplina" erro={errors.disciplinaId?.message}>
              <select id={`d${aula.id}`} className={classeSelect} {...register("disciplinaId")}>{DISCIPLINAS.map((d, i) => <option key={d} value={i + 1}>{d}</option>)}</select>
            </Campo>
            <Campo id={`t${aula.id}`} rotulo="Data" erro={errors.data?.message}>
              <Input id={`t${aula.id}`} type="date" aria-invalid={!!errors.data} {...register("data")} />
            </Campo>
            <DialogFooter><Button type="submit" disabled={pendente}>{pendente ? "Salvando…" : "Salvar aula"}</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      <ConfirmarExclusao rotulo="Excluir aula" titulo={`Excluir a aula de ${aula.rotulo}?`}
        texto="A aula ainda não tem chamada. Depois de excluída, ela some da lista e do início." acao={() => excluirAula(aula.id)} />
    </span>
  );
}
