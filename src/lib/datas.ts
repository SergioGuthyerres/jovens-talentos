// Datas sempre no fuso de Fortaleza (RNF07).
const FUSO = "America/Fortaleza";

export function hojeISO(agora = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: FUSO }).format(agora); // 2026-12-02
}

const fmt = (opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC", ...opts });

// Datas do banco (sem hora) são interpretadas em UTC para não "voltar" um dia.
const d = (iso: string) => new Date(`${iso}T00:00:00Z`);

export const diaCurto = (iso: string) => fmt({ day: "2-digit", month: "2-digit" }).format(d(iso)); // 02/12
export const diaSemana = (iso: string) => {
  const s = fmt({ weekday: "long" }).format(d(iso)).replace("-feira", "");
  return s[0].toUpperCase() + s.slice(1);
}; // Quarta
export const diaPorExtenso = (iso: string) =>
  `${diaSemana(iso)}, ${fmt({ day: "numeric", month: "long" }).format(d(iso))}`; // Quarta, 2 de dezembro

export function saudacao(agora = new Date()) {
  const h = Number(new Intl.DateTimeFormat("pt-BR", { timeZone: FUSO, hour: "numeric", hourCycle: "h23" }).format(agora));
  return h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite";
}

export const br = (iso: string) => iso.split("-").reverse().join("/"); // 02/12/2026
