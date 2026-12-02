"use client";

import { Button } from "@/components/ui/button";

export default function Erro({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto grid max-w-md gap-3 py-16 text-center">
      <h1 className="text-xl font-semibold">Não foi possível carregar esta página</h1>
      <p className="text-muted-foreground">Verifique a conexão e tente de novo. Se continuar, avise o administrador.</p>
      <Button onClick={reset} className="mx-auto">Tentar de novo</Button>
    </div>
  );
}
