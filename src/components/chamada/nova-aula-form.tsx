"use client";

import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import type { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Campo, classeSelect } from "@/components/campo";
import { useAcao } from "@/hooks/use-acao";
import { criarAula } from "@/server/actions/escola";
import { aulaSchema, type AulaDados } from "@/lib/validations/escola";

export const DISCIPLINAS = ["Geometria", "Teoria dos Números", "Combinatória", "Álgebra"];

export function NovaAulaForm({ hoje }: { hoje: string }) {
  const router = useRouter();
  const { register, handleSubmit, setError, formState: { errors } } = useForm<z.input<typeof aulaSchema>, unknown, AulaDados>({
    resolver: zodResolver(aulaSchema), defaultValues: { data: hoje },
  });
  const { pendente, executar } = useAcao();

  return (
    <form noValidate className="grid items-start gap-4 sm:grid-cols-[1fr_1.4fr_1fr_auto]"
      onSubmit={handleSubmit((d) => executar(() => criarAula(d), (r) => router.push(`/chamada/${r.id}`),
        (r) => Object.entries(r.campos ?? {}).forEach(([k, m]) => setError(k as keyof AulaDados, { message: m }))))}>
      <Campo id="nivelId" rotulo="Nível" erro={errors.nivelId?.message}>
        <select id="nivelId" className={classeSelect} aria-invalid={!!errors.nivelId} {...register("nivelId")}>
          <option value="">Escolha</option>{[1, 2, 3].map((n) => <option key={n} value={n}>Nível {n}</option>)}
        </select>
      </Campo>
      <Campo id="disciplinaId" rotulo="Disciplina" erro={errors.disciplinaId?.message}>
        <select id="disciplinaId" className={classeSelect} aria-invalid={!!errors.disciplinaId} {...register("disciplinaId")}>
          <option value="">Escolha</option>{DISCIPLINAS.map((d, i) => <option key={d} value={i + 1}>{d}</option>)}
        </select>
      </Campo>
      <Campo id="data" rotulo="Data" erro={errors.data?.message}>
        <Input id="data" type="date" aria-invalid={!!errors.data} {...register("data")} />
      </Campo>
      <Button type="submit" size="lg" className="sm:mt-6" disabled={pendente}>{pendente ? "Criando…" : "Criar e fazer chamada"}</Button>
    </form>
  );
}
