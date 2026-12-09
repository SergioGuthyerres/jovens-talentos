import { z } from "zod";

const data = z.iso.date("Informe uma data válida.");
const nivelId = z.coerce.number().int().min(1, "Escolha o nível.").max(3, "Escolha o nível.");

export const ANOS = [
  ["6ef", "6º ano EF"], ["7ef", "7º ano EF"], ["8ef", "8º ano EF"], ["9ef", "9º ano EF"],
  ["1em", "1º ano EM"], ["2em", "2º ano EM"], ["3em", "3º ano EM"],
] as const;

export const alunoSchema = z.object({
  nome: z.string().trim().min(3, "Informe o nome completo, com pelo menos 3 letras."),
  anoEscolar: z.enum(["6ef", "7ef", "8ef", "9ef", "1em", "2em", "3em"], "Escolha o ano escolar."),
  nivelId,
  bolsista: z.boolean(),
  fundacao: z.string().trim().max(60).optional(),
});
export type AlunoDados = z.infer<typeof alunoSchema>;

export const aulaSchema = z.object({
  nivelId,
  disciplinaId: z.coerce.number().int().min(1, "Escolha a disciplina.").max(4, "Escolha a disciplina."),
  data,
});
export type AulaDados = z.infer<typeof aulaSchema>;

export const simuladoSchema = z.object({ nivelId, data });
export type SimuladoDados = z.infer<typeof simuladoSchema>;

export const chamadaSchema = z.object({
  aulaId: z.number().int().positive(),
  // alunos sem marcação são salvos como falta
  marcacoes: z.record(z.string(), z.enum(["presente", "falta"])),
});

const pontos = z.number().min(0, "Os pontos vão de 0 a 10.").max(10, "Os pontos vão de 0 a 10.");
export const notasSchema = z.object({
  simuladoId: z.number().int().positive(),
  linhas: z.array(z.object({
    alunoId: z.number().int().positive(),
    faltou: z.boolean(),
    pontos: z.tuple([pontos, pontos, pontos, pontos]).nullable(),
  })).refine((l) => l.every((x) => x.faltou || x.pontos), "Preencha as 4 questões ou marque Faltou."),
});
export type NotasDados = z.infer<typeof notasSchema>;

export const alunoEdicaoSchema = alunoSchema.omit({ nivelId: true });
export type AlunoEdicaoDados = z.infer<typeof alunoEdicaoSchema>;

export const mudarNivelSchema = z.object({ nivelId, data });
export type MudarNivelDados = z.infer<typeof mudarNivelSchema>;

export const desligarSchema = z.object({
  motivo: z.string().trim().min(3, "Escreva o motivo do desligamento."),
  data,
});
export type DesligarDados = z.infer<typeof desligarSchema>;
