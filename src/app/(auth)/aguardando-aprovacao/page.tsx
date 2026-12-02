import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { obterUsuario } from "@/server/sessao";
import { sair } from "@/server/actions/auth";

export const metadata: Metadata = { title: "Aguardando aprovação" };

// Única tela da conta pendente. Quem já foi aprovado volta para o início.
export default async function AguardandoPage() {
  const u = await obterUsuario();
  if (!u) redirect("/login");
  if (u.papel !== "pendente") redirect("/");
  return (
    <div className="grid gap-4">
      <Clock className="size-8 text-muted-foreground" aria-hidden />
      <h1 className="text-2xl font-semibold">Conta aguardando aprovação</h1>
      <p className="text-muted-foreground">Olá, {u.nome}. O administrador precisa aprovar sua conta e definir seu papel antes do primeiro acesso.</p>
      <p className="text-sm text-muted-foreground">{u.email}</p>
      <form action={sair}><Button type="submit" variant="outline" size="lg" className="h-10 w-full">Sair</Button></form>
    </div>
  );
}
