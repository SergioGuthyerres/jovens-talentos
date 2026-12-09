import Link from "next/link";
import { Marca } from "@/components/marca";
import { NavLink } from "./nav-link";
import { sair } from "@/server/actions/auth";
import { pode } from "@/lib/permissoes";
import type { Usuario } from "@/server/sessao";

const ITENS = [
  { href: "/", rotulo: "Início" },
  { href: "/chamada", rotulo: "Chamada" },
  { href: "/notas", rotulo: "Notas" },
  { href: "/alunos", rotulo: "Alunos" },
  { href: "/relatorios", rotulo: "Relatórios" },
];

export function MenuTopo({ usuario }: { usuario: Usuario }) {
  return (
    <header className="sticky top-0 z-20 border-b bg-card/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 sm:px-6">
        <Link href="/" aria-label="Início"><Marca /></Link>
        <nav aria-label="Principal" className="order-last -mx-1 flex w-full gap-1 overflow-x-auto sm:order-none sm:w-auto">
          {ITENS.map((i) => <NavLink key={i.href} href={i.href}>{i.rotulo}</NavLink>)}
          {pode(usuario.papel, "gerenciarUsuarios") && <><NavLink href="/admin/usuarios">Usuários</NavLink><NavLink href="/admin/historico">Histórico</NavLink></>}
        </nav>
        <div className="ml-auto flex items-center gap-3 text-sm">
          <span className="hidden text-muted-foreground md:inline">{usuario.nome} · {usuario.papel === "admin" ? "Administrador" : "Tutor"}</span>
          <form action={sair}><button type="submit" className="text-muted-foreground underline underline-offset-2 hover:text-foreground">Sair</button></form>
        </div>
      </div>
    </header>
  );
}
