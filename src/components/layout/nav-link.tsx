"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

// Único pedaço do menu que precisa do navegador: saber qual item está ativo.
export function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  const caminho = usePathname();
  const ativo = href === "/" ? caminho === "/" : caminho.startsWith(href);
  return (
    <Link href={href} aria-current={ativo ? "page" : undefined}
      className={cn("rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground whitespace-nowrap",
        ativo && "bg-primary text-primary-foreground hover:text-primary-foreground")}>
      {children}
    </Link>
  );
}
