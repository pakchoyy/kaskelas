const currencyFormatter = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
});

export function formatCurrency(value: number): string {
  return currencyFormatter.format(value);
}

/** Isian nominal yang diketik ("500000" atau "500.000") menjadi teks berformat "500.000". */
export function formatNominalInput(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  return digits ? Number(digits).toLocaleString('id-ID') : '';
}

/** "500.000" -> 500000 */
export function parseNominalInput(value: string): number {
  return Number(value.replace(/\D/g, '')) || 0;
}

/**
 * Bagian orang ke-`index` saat `total` rupiah dibagi rata ke `count` orang.
 * Sisa rupiah diberikan ke orang paling atas, jadi jumlah semua bagian tepat sama dengan total.
 */
export function evenShare(total: number, count: number, index: number): number {
  if (count <= 0) return 0;
  return Math.floor(total / count) + (index < total % count ? 1 : 0);
}
