export type ReceiptText = { str: string; transform: number[]; width: number; height: number };
export type ReceiptPosition = { pageIndex: number; x: number; y: number; width: number; height: number };

export function readReceiptPosition(value: unknown): ReceiptPosition | null {
  if (!value || typeof value !== 'object') return null;
  const p = value as Record<string, unknown>;
  if (!['pageIndex', 'x', 'y', 'width', 'height'].every((key) => typeof p[key] === 'number' && Number.isFinite(p[key]))) return null;
  const result = p as ReceiptPosition;
  return Number.isInteger(result.pageIndex) && result.pageIndex >= 0 && result.x >= 0 && result.y >= 0 && result.width > 0 && result.height > 0 ? result : null;
}

/** PDF text coordinates use the bottom-left origin, just like pdf-lib. */
export function receiptPosition(items: ReceiptText[], pageIndex: number, pageWidth: number, pageHeight: number): ReceiptPosition | null {
  const label = items.find((item) => /\brecibi\b/.test(item.str.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()));
  if (!label) return null;
  const x = label.transform[4]; const baseline = label.transform[5];
  if (x === undefined || baseline === undefined) return null;
  const width = Math.min(150, pageWidth - x - 12);
  const height = Math.min(45, pageHeight - baseline - label.height - 8);
  if (width <= 0 || height <= 0) return null;
  return { pageIndex, x, y: baseline + label.height + 4, width, height };
}