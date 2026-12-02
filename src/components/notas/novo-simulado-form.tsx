"use client";

import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import type { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Campo, classeSelect } from "@/components/campo";
import { useAcao } from "@/hooks/use-acao";
import { criarSimulado } from "@/server/actions/escola";
import { simuladoSchema, type SimuladoDados } from "@/lib/validations/escola";

export function NovoSimuladoForm({ domingo }: { domingo: string }) {
  const router = useRouter();
  const { register, handleSubmit, setError, formState: { errors } } = useForm<z.input<typeof simuladoSchema>, unknown, SimuladoDados>({
    resolver: zodResolver(simuladoSchema), defaultValues: { data: domingo },
  });
  const { pendente, executar } = useAcao();
  return (
    <form noValidate className="grid items-start gap-4 sm:grid-cols-[1fr_1fr_auto]"
      onSubmit={handleSubmit((d) => executar(() => criarSimulado(d), (r) => router.push(`/notas/${r.id}`),
        (r) => Object.entries(r.campos ?? {}).forEach(([k, m]) => setError(k as keyof SimuladoDados, { message: m }))))}>
      <Campo id="nivelId" rotulo="Nível" erro={errors.nivelId?.message}>
        <select id="nivelId" className={classeSelect} aria-invalid={!!errors.nivelId} {...register("nivelId")}>
          <option value="">Escolha</option>{[1, 2, 3].map((n) => <option key={n} value={n}>Nível {n}</option>)}
        </select>
      </Campo>
      <Campo id="data" rotulo="Data da prova" erro={errors.data?.message}>
        <Input id="data" type="date" aria-invalid={!!errors.data} {...register("data")} />
      </Campo>
      <Button type="submit" size="lg" className="sm:mt-6" disabled={pendente}>{pendente ? "Criando…" : "Criar e lançar notas"}</Button>
    </form>
  );
}
