import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { obterUsuario } from "@/server/sessao";
import { CadastroForm } from "@/components/auth/cadastro-form";

export const metadata: Metadata = { title: "Criar conta" };

export default async function CadastroPage() {
  if (await obterUsuario()) redirect("/");
  return <CadastroForm />;
}
