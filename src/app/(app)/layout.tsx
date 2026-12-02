import { MenuTopo } from "@/components/layout/menu-topo";
import { exigirUsuario } from "@/server/sessao";

// Layout compartilhado da área logada. Lê a sessão no servidor:
// sem sessão vai para /login, conta pendente vai para /aguardando-aprovacao.
export default async function AppLayout({ children }: LayoutProps<"/">) {
  const usuario = await exigirUsuario();
  return (
    <>
      <MenuTopo usuario={usuario} />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">{children}</main>
    </>
  );
}
