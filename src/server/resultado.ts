// Formato de retorno das Server Actions, usado pelos toasts e pelos erros de campo.
export type Resultado =
  | { ok: true; mensagem: string; id?: number }
  | { ok: false; erro: string; campos?: Record<string, string> };

import type { z } from "zod";
export function errosDeCampo(e: z.ZodError): Resultado {
  const campos: Record<string, string> = {};
  for (const i of e.issues) campos[i.path.join(".") || "_"] ??= i.message;
  return { ok: false, erro: e.issues[0]?.message ?? "Dados inválidos.", campos };
}
