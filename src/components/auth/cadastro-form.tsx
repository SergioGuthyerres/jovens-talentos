"use client";

import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2 } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Campo } from "@/components/campo";
import { useAcao } from "@/hooks/use-acao";
import { cadastrar } from "@/server/actions/auth";
import { cadastroSchema, type CadastroDados } from "@/lib/validations/auth";

export function CadastroForm() {
  const { register, handleSubmit, setError, formState: { errors } } = useForm<CadastroDados>({ resolver: zodResolver(cadastroSchema) });
  const { pendente, executar } = useAcao();
  const [criada, setCriada] = useState(false);

  if (criada) {
    return (
      <div className="grid gap-4">
        <CheckCircle2 className="size-8 text-sucesso" aria-hidden />
        <h1 className="text-2xl font-semibold">Conta criada</h1>
        <p className="text-muted-foreground">O administrador precisa aprovar e definir seu papel antes do primeiro acesso.</p>
        <Link href="/login" className={buttonVariants({ size: "lg", className: "h-10" })}>Ir para o login</Link>
      </div>
    );
  }

  return (
    <form noValidate className="grid gap-4" onSubmit={handleSubmit((d) => executar(() => cadastrar(d), () => setCriada(true),
      (r) => Object.entries(r.campos ?? {}).forEach(([k, m]) => setError(k as keyof CadastroDados, { message: m }))))}>
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold">Criar conta</h1>
        <p className="text-sm text-muted-foreground">A conta só ganha acesso depois que o administrador aprovar.</p>
      </div>
      <Campo id="nome" rotulo="Nome completo" erro={errors.nome?.message}>
        <Input id="nome" autoComplete="name" className="h-10" aria-invalid={!!errors.nome} {...register("nome")} />
      </Campo>
      <Campo id="email" rotulo="E-mail" erro={errors.email?.message}>
        <Input id="email" type="email" autoComplete="email" placeholder="voce@exemplo.com" className="h-10" aria-invalid={!!errors.email} {...register("email")} />
      </Campo>
      <Campo id="senha" rotulo="Senha" erro={errors.senha?.message} dica="Pelo menos 8 caracteres.">
        <Input id="senha" type="password" autoComplete="new-password" className="h-10" aria-invalid={!!errors.senha} {...register("senha")} />
      </Campo>
      <Button type="submit" size="lg" className="h-10" disabled={pendente}>{pendente ? "Criando conta…" : "Criar conta"}</Button>
      <p className="text-sm text-muted-foreground">Já tem conta? <Link href="/login" className="text-foreground underline underline-offset-2">Entrar</Link></p>
    </form>
  );
}
