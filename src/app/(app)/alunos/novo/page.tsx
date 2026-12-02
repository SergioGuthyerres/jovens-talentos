import type { Metadata } from "next";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { AcessoRestrito } from "@/components/cabecalho";
import { AlunoForm } from "@/components/alunos/aluno-form";
import { exigirUsuario } from "@/server/sessao";
import { pode } from "@/lib/permissoes";

export const metadata: Metadata = { title: "Novo aluno" };

export default async function NovoAlunoPage() {
  const usuario = await exigirUsuario();
  if (!pode(usuario.papel, "gerenciarAlunos")) return <AcessoRestrito />;
  return (
    <div className="mx-auto max-w-2xl">
      <p className="mb-1 text-sm text-muted-foreground"><Link href="/alunos" className="underline underline-offset-2">Alunos</Link> / Novo</p>
      <h1 className="mb-1 text-3xl font-semibold">Novo aluno</h1>
      <p className="mb-5 text-muted-foreground">O aluno entra como ativo no nível escolhido, a partir de hoje.</p>
      <Card className="px-5 py-5"><AlunoForm /></Card>
    </div>
  );
}
