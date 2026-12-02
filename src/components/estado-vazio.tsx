import type { LucideIcon } from "lucide-react";

// Lista sem dados: diz o que aparece ali e qual é a próxima ação.
export function EstadoVazio({ icone: Icone, titulo, texto, children }: {
  icone: LucideIcon; titulo: string; texto: string; children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-2 px-6 py-12 text-center">
      <Icone className="size-8 text-muted-foreground" aria-hidden />
      <p className="font-medium">{titulo}</p>
      <p className="max-w-sm text-sm text-muted-foreground">{texto}</p>
      {children && <div className="mt-2">{children}</div>}
    </div>
  );
}
