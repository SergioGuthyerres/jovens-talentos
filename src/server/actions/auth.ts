"use server";

import { APIError } from "better-auth/api";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "../auth";
import { errosDeCampo, type Resultado } from "../resultado";
import { cadastroSchema, entrarSchema, type CadastroDados, type EntrarDados } from "@/lib/validations/auth";

export async function entrar(dados: EntrarDados): Promise<Resultado> {
  const v = entrarSchema.safeParse(dados);
  if (!v.success) return errosDeCampo(v.error);
  try {
    // nextCookies() grava o cookie de sessão nesta resposta.
    await auth.api.signInEmail({ body: { email: v.data.email, password: v.data.senha }, headers: await headers() });
  } catch (e) {
    if (e instanceof APIError) {
      const bloqueado = String(e.body?.code ?? "").includes("BANNED");
      return { ok: false, erro: bloqueado ? "Este usuário foi desativado. Fale com o administrador." : "E-mail ou senha incorretos." };
    }
    throw e;
  }
  redirect("/"); // o layout da área logada manda a conta pendente para /aguardando-aprovacao
}

export async function cadastrar(dados: CadastroDados): Promise<Resultado> {
  const v = cadastroSchema.safeParse(dados);
  if (!v.success) return errosDeCampo(v.error);
  try {
    // O papel nunca vem do formulário: o plugin admin cria a conta como "pendente".
    await auth.api.signUpEmail({ body: { name: v.data.nome, email: v.data.email, password: v.data.senha }, headers: await headers() });
  } catch (e) {
    if (e instanceof APIError) {
      const existe = String(e.body?.code ?? "").includes("ALREADY_EXISTS");
      return existe
        ? { ok: false, erro: "Já existe uma conta com este e-mail.", campos: { email: "Já existe uma conta com este e-mail." } }
        : { ok: false, erro: "Não foi possível criar a conta. Tente de novo." };
    }
    throw e;
  }
  return { ok: true, mensagem: "Conta criada. Ela fica pendente até o administrador aprovar." };
}

export async function sair() {
  await auth.api.signOut({ headers: await headers() });
  redirect("/login");
}
