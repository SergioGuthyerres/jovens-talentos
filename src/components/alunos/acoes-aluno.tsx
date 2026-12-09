"use client";

import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Campo, classeSelect } from "@/components/campo";
import { useAcao } from "@/hooks/use-acao";
import { desligarAluno, mudarNivel, reativarAluno } from "@/server/actions/escola";
import { desligarSchema, mudarNivelSchema, type DesligarDados, type MudarNivelDados } from "@/lib/validations/escola";

type Aluno = { id: number; nome: string; nivel: number | null; situacao: string };

// Ações do Administrador na ficha do aluno.
export function AcoesAluno({ aluno, hoje }: { aluno: Aluno; hoje: string }) {
  if (aluno.situacao !== "ativo") return <Reativar aluno={aluno} />;
  return (
    <div className="flex flex-wrap gap-2">
      <Link href={`/alunos/${aluno.id}/editar`} className={buttonVariants({ variant: "outline" })}>Editar</Link>
      <MudarNivel aluno={aluno} hoje={hoje} />
      <Desligar aluno={aluno} hoje={hoje} />
    </div>
  );
}

function MudarNivel({ aluno, hoje }: { aluno: Aluno; hoje: string }) {
  const [aberto, setAberto] = useState(false);
  const { register, handleSubmit, formState: { errors } } = useForm<z.input<typeof mudarNivelSchema>, unknown, MudarNivelDados>({
    resolver: zodResolver(mudarNivelSchema), defaultValues: { data: hoje },
  });
  const { pendente, executar } = useAcao();
  return (
    <Dialog open={aberto} onOpenChange={setAberto}>
      <DialogTrigger render={<Button variant="outline" />}>Mudar nível</DialogTrigger>
      <DialogContent>
        <form noValidate className="grid gap-4" onSubmit={handleSubmit((d) => executar(() => mudarNivel(aluno.id, d), () => setAberto(false)))}>
          <DialogHeader>
            <DialogTitle>Mudar o nível de {aluno.nome}</DialogTitle>
            <DialogDescription>O período no Nível {aluno.nivel} fica guardado, e os resultados antigos continuam ligados a ele.</DialogDescription>
          </DialogHeader>
          <Campo id="novo-nivel" rotulo="Novo nível" erro={errors.nivelId?.message}>
            <select id="novo-nivel" className={classeSelect} aria-invalid={!!errors.nivelId} {...register("nivelId")}>
              <option value="">Escolha</option>{[1, 2, 3].filter((n) => n !== aluno.nivel).map((n) => <option key={n} value={n}>Nível {n}</option>)}
            </select>
          </Campo>
          <Campo id="nivel-data" rotulo="A partir de" erro={errors.data?.message}>
            <Input id="nivel-data" type="date" {...register("data")} />
          </Campo>
          <DialogFooter><Button type="submit" disabled={pendente}>{pendente ? "Salvando…" : "Mudar nível"}</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function Desligar({ aluno, hoje }: { aluno: Aluno; hoje: string }) {
  const [aberto, setAberto] = useState(false);
  const { register, handleSubmit, formState: { errors } } = useForm<DesligarDados>({
    resolver: zodResolver(desligarSchema), defaultValues: { data: hoje, motivo: "" },
  });
  const { pendente, executar } = useAcao();
  return (
    <Dialog open={aberto} onOpenChange={setAberto}>
      <DialogTrigger render={<Button variant="destructive" />}>Desligar</DialogTrigger>
      <DialogContent>
        <form noValidate className="grid gap-4" onSubmit={handleSubmit((d) => executar(() => desligarAluno(aluno.id, d), () => setAberto(false)))}>
          <DialogHeader>
            <DialogTitle>Desligar {aluno.nome}?</DialogTitle>
            <DialogDescription>O aluno sai das chamadas e dos alertas. Nada é apagado, e ele pode ser reativado.</DialogDescription>
          </DialogHeader>
          <Campo id="motivo" rotulo="Motivo" erro={errors.motivo?.message}>
            <Textarea id="motivo" rows={3} aria-invalid={!!errors.motivo} {...register("motivo")} />
          </Campo>
          <Campo id="saida" rotulo="Data" erro={errors.data?.message}>
            <Input id="saida" type="date" {...register("data")} />
          </Campo>
          <DialogFooter><Button type="submit" variant="destructive" disabled={pendente}>{pendente ? "Desligando…" : "Desligar aluno"}</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function Reativar({ aluno }: { aluno: Aluno }) {
  const { pendente, executar } = useAcao();
  return <Button variant="outline" disabled={pendente} onClick={() => executar(() => reativarAluno(aluno.id))}>{pendente ? "Reativando…" : "Reativar aluno"}</Button>;
}
