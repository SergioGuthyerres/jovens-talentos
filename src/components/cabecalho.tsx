export function Cabecalho({ titulo, subtitulo, children }: { titulo: string; subtitulo?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end gap-3">
      <div className="min-w-0 flex-1">
        <h1 className="text-3xl font-semibold">{titulo}</h1>
        {subtitulo && <p className="mt-1 text-muted-foreground">{subtitulo}</p>}
      </div>
      {children}
    </div>
  );
}

export function AcessoRestrito() {
  return (
    <div className="mx-auto grid max-w-md gap-2 py-16 text-center">
      <h1 className="text-xl font-semibold">Só o Administrador acessa esta página</h1>
      <p className="text-muted-foreground">O servidor recusa o pedido mesmo quando o endereço é digitado direto no navegador.</p>
    </div>
  );
}
