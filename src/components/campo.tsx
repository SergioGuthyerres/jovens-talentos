import { Label } from "@/components/ui/label";

// Rótulo, campo e mensagem de erro vinda do mesmo esquema Zod do servidor.
export function Campo({ id, rotulo, erro, children, dica }: {
  id: string; rotulo: string; erro?: string; dica?: string; children: React.ReactNode;
}) {
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id}>{rotulo}</Label>
      {children}
      {erro ? <p id={`${id}-erro`} className="text-sm text-destructive" role="alert">{erro}</p>
        : dica ? <p className="text-sm text-muted-foreground">{dica}</p> : null}
    </div>
  );
}

export const classeSelect =
  "h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive";
