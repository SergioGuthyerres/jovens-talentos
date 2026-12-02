import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export default function NaoEncontrado() {
  return (
    <main className="mx-auto grid max-w-md flex-1 content-center gap-3 px-4 text-center">
      <h1 className="text-2xl font-semibold">Página não encontrada</h1>
      <p className="text-muted-foreground">O endereço não existe ou o registro foi removido.</p>
      <Link href="/" className={buttonVariants({ className: "mx-auto" })}>Voltar ao início</Link>
    </main>
  );
}
