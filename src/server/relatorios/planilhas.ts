import "server-only";
import ExcelJS from "exceljs";

type Coluna = { titulo: string; chave: string; largura?: number; formato?: string };

// Gera um .xlsx com cabeçalho em negrito e a primeira linha congelada.
export async function planilha(nome: string, titulo: string, colunas: Coluna[], dados: Record<string, unknown>[]) {
  const wb = new ExcelJS.Workbook();
  wb.creator = "Jovens Talentos";
  const ws = wb.addWorksheet(nome, { views: [{ state: "frozen", ySplit: 2 }] });
  ws.mergeCells(1, 1, 1, colunas.length);
  ws.getCell(1, 1).value = titulo;
  ws.getCell(1, 1).font = { bold: true, size: 13 };
  ws.getRow(2).values = colunas.map((c) => c.titulo);
  ws.getRow(2).font = { bold: true, color: { argb: "FFFFFFFF" } };
  ws.getRow(2).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF7A1F3D" } };
  colunas.forEach((c, i) => { ws.getColumn(i + 1).width = c.largura ?? 14; if (c.formato) ws.getColumn(i + 1).numFmt = c.formato; });
  for (const d of dados) ws.addRow(colunas.map((c) => d[c.chave] ?? null));
  return Buffer.from(await wb.xlsx.writeBuffer());
}
