import "server-only";
import type { db } from "./db";
import { historico } from "./db/schema";

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

// Regra 16: toda criação, alteração ou anulação fica registrada, na mesma transação.
export function registrar(tx: Tx, r: {
  tabela: string; registroId: string | number; acao: "criar" | "alterar" | "anular" | "excluir";
  antes?: unknown; depois?: unknown; userId: string;
}) {
  return tx.insert(historico).values({ ...r, registroId: String(r.registroId), antes: r.antes ?? null, depois: r.depois ?? null });
}
