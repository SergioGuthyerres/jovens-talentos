import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { obterUsuario } from "@/server/sessao";
import { LoginForm } from "@/components/auth/login-form";

export const metadata: Metadata = { title: "Entrar" };

export default async function LoginPage() {
  if (await obterUsuario()) redirect("/");
  return (
    <div className="grid gap-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold">Entrar</h1>
        <p className="text-sm text-muted-foreground">Use o e-mail e a senha da sua conta.</p>
      </div>
      <LoginForm />
    </div>
  );
}
