import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "./auth";
import { pode, type Acao, type Papel } from "@/lib/permissoes";

export type Usuario = { id: string; nome: string; email: string; papel: Papel };

// Lê a sessão uma vez por requisição (cache do React).
export const obterUsuario = cache(async (): Promise<Usuario | null> => {
  const s = await auth.api.getSession({ headers: await headers() });
  if (!s) return null;
  const { id, name, email, role } = s.user as typeof s.user & { role?: string };
  return { id, nome: name, email, papel: (role ?? "pendente") as Papel };
});

// Páginas da área logada: sem sessão vai para /login; conta pendente espera aprovação.
export async function exigirUsuario(): Promise<Usuario> {
  const u = await obterUsuario();
  if (!u) redirect("/login");
  if (u.papel === "pendente") redirect("/aguardando-aprovacao");
  return u;
}

export class SemPermissao extends Error {
  constructor() {
    super("Você não tem permissão para fazer isso.");
  }
}

// A verificação que vale: toda Server Action, query e Route Handler chama esta função.
export async function exigirPapel(acao: Acao): Promise<Usuario> {
  const u = await obterUsuario();
  if (!u || !pode(u.papel, acao)) throw new SemPermissao();
  return u;
}
