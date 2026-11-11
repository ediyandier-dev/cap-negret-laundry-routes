import type { FilaRuta } from './route-csv';

export type PdfItem = { str: string; x: number; y: number; page: number };
const COLS = [
  ['zona', /^zona$/], ['hora_apertura', /^h\.?\s*ap/], ['hora_reparto', /^h\.?\s*re/], ['cliente', /^cliente$/],
  ['papel', /^pa$/], ['pago_contado', /^pc$/], ['llaves', /^ll$/], ['codigo_acceso', /^c[oó]d/], ['recogida', /^r$/],
  ['salen_carros', /^sc$/], ['salen_sacas', /^ss$/], ['ce', /^ce$/], ['se', /^se$/],
] as const;
type Key = (typeof COLS)[number][0];

/** Turn positioned PDF text (same columns as the app's report, plus PC) into editable route rows. */
export function parseRutaPdfItems(items: PdfItem[]): FilaRuta[] {
  const lines = new Map<string, PdfItem[]>();
  for (const it of items) {
    if (!it.str.trim()) continue;
    const k = `${it.page}:${Math.round(it.y / 3)}`;
    lines.set(k, [...(lines.get(k) ?? []), it]);
  }
  const sorted = [...lines.values()].map((l) => l.sort((a, b) => a.x - b.x))
    .sort((a, b) => a[0]!.page - b[0]!.page || b[0]!.y - a[0]!.y);
  let header: { key: Key; x: number }[] | null = null;
  const rows: FilaRuta[] = [];
  for (const line of sorted) {
    const found = line.map((it) => ({ it, col: COLS.find(([, re]) => re.test(it.str.trim().toLowerCase())) }));
    if (found.filter((f) => f.col).length >= 5 && found.some((f) => f.col?.[0] === 'cliente')) {
      header = found.filter((f) => f.col).map((f) => ({ key: f.col![0], x: f.it.x }));
      continue;
    }
    if (!header) continue;
    const cells: Partial<Record<Key, string>> = {};
    for (const it of line) {
      const col = header.reduce((best, h) => (h.x <= it.x + 2 && h.x > best.x ? h : best), { key: header[0]!.key, x: -Infinity });
      cells[col.key] = `${cells[col.key] ? cells[col.key] + ' ' : ''}${it.str.trim()}`;
    }
    const zona = cells.zona ?? '';
    if (/^totales?$/i.test(zona.trim()) || !cells.cliente?.trim()) continue;
    const mark = (k: Key) => /^(x|si|sí|s|1)$/i.test(cells[k]?.trim() ?? '');
    const num = (k: Key) => { const n = parseInt(cells[k] ?? '', 10); return Number.isFinite(n) && n > 0 ? n : 0; };
    rows.push({ orden: rows.length + 1, zona, cliente: cells.cliente.trim(), hora_apertura: cells.hora_apertura ?? '', hora_reparto: cells.hora_reparto ?? '',
      papel: mark('papel'), pago_contado: mark('pago_contado'), llaves: mark('llaves'), codigo_acceso: cells.codigo_acceso ?? '', recogida: mark('recogida'),
      salen_carros: num('salen_carros'), salen_sacas: num('salen_sacas'), notas: '' });
  }
  if (!header) throw new Error('No encuentro la tabla del informe en el PDF (columnas Zona, Cliente, SC, SS…)');
  if (!rows.length) throw new Error('El PDF no tiene paradas con cliente');
  return rows;
}

export async function leerRutaPdf(file: File): Promise<FilaRuta[]> {
  const pdfjs = await import('pdfjs-dist');
  const worker = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default;
  pdfjs.GlobalWorkerOptions.workerSrc = worker;
  const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
  const items: PdfItem[] = [];
  for (let p = 1; p <= pdf.numPages; p++) {
    const content = await (await pdf.getPage(p)).getTextContent();
    for (const it of content.items) if ('str' in it) items.push({ str: it.str, x: Number(it.transform[4]), y: Number(it.transform[5]), page: p });
  }
  if (!items.some((i) => i.str.trim())) throw new Error('Este PDF es una imagen escaneada; necesito un PDF con texto');
  return parseRutaPdfItems(items);
}
