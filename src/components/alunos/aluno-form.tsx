"use client";

import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import type { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Campo, classeSelect } from "@/components/campo";
import { useAcao } from "@/hooks/use-acao";
import { criarAluno } from "@/server/actions/escola";
import { ANOS, alunoSchema, type AlunoDados } from "@/lib/validations/escola";

export function AlunoForm() {
  const router = useRouter();
  const { register, handleSubmit, control, setValue, formState: { errors } } = useForm<z.input<typeof alunoSchema>, unknown, AlunoDados>({
    resolver: zodResolver(alunoSchema), defaultValues: { bolsista: false },
  });
  const { pendente, executar } = useAcao();
  const bolsista = useWatch({ control, name: "bolsista" });

  return (
    <form noValidate className="grid gap-5 sm:grid-cols-2"
      onSubmit={handleSubmit((d) => executar(() => criarAluno(d), (r) => router.push(`/alunos?id=${r.id}`)))}>
      <div className="sm:col-span-2">
        <Campo id="nome" rotulo="Nome completo" erro={errors.nome?.message}>
          <Input id="nome" className="h-10" aria-invalid={!!errors.nome} {...register("nome")} />
        </Campo>
      </div>
      <Campo id="anoEscolar" rotulo="Ano escolar" erro={errors.anoEscolar?.message}>
        <select id="anoEscolar" className={classeSelect + " h-10"} aria-invalid={!!errors.anoEscolar} {...register("anoEscolar")}>
          <option value="">Escolha</option>{ANOS.map(([v, r]) => <option key={v} value={v}>{r}</option>)}
        </select>
      </Campo>
      <Campo id="nivelId" rotulo="Nível" erro={errors.nivelId?.message} dica="Nível 1: 6º e 7º · Nível 2: 8º e 9º · Nível 3: Ensino Médio">
        <select id="nivelId" className={classeSelect + " h-10"} aria-invalid={!!errors.nivelId} {...register("nivelId")}>
          <option value="">Escolha</option>{[1, 2, 3].map((n) => <option key={n} value={n}>Nível {n}</option>)}
        </select>
      </Campo>
      <div className="flex items-center gap-2.5 sm:col-span-2">
        <Checkbox id="bolsista" checked={!!bolsista} onCheckedChange={(v) => setValue("bolsista", v === true)} />
        <Label htmlFor="bolsista">Recebe bolsa (exige 75% de frequência)</Label>
      </div>
      {bolsista && (
        <Campo id="fundacao" rotulo="Fundação que paga a bolsa" erro={errors.fundacao?.message}>
          <Input id="fundacao" placeholder="FAPEMA" className="h-10" {...register("fundacao")} />
        </Campo>
      )}
      <div className="flex gap-2 sm:col-span-2">
        <Button type="submit" size="lg" disabled={pendente}>{pendente ? "Cadastrando…" : "Cadastrar aluno"}</Button>
        <Button type="button" size="lg" variant="outline" onClick={() => router.back()}>Cancelar</Button>
      </div>
    </form>
  );
}
