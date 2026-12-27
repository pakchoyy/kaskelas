import { useState } from 'react';
import { isKwaru } from '../../lib/appScope';
import type { RecapData } from '../../services/api';

export const monthShortNames = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
export const triwulanRanges = ['Januari - Maret', 'April - Juni', 'Juli - September', 'Oktober - Desember'];

export type RecapFilter = 'buku-murid' | 'kas-kelas' | 'tabungan' | 'amal-jumat' | 'paguyuban-ngaji' | 'lks' | 'tabungan-guru-bulanan' | 'tabungan-guru-tw' | 'pisangisasi' | 'triwulan-jamaah';

const guruFilters: RecapFilter[] = ['tabungan-guru-bulanan', 'tabungan-guru-tw'];
const kwaruFilters: RecapFilter[] = ['pisangisasi', 'triwulan-jamaah'];

/**
 * Jenis rekap yang valid untuk mode saat ini, supaya data guru tidak pernah memakai filter siswa
 * (dan sebaliknya) walau pilihan belum sempat disesuaikan setelah ganti mode.
 */
export function normalizeFilter(filter: RecapFilter, mode: 'siswa' | 'guru'): RecapFilter {
  if (mode === 'guru') return guruFilters.includes(filter) ? filter : 'tabungan-guru-bulanan';
  if (isKwaru) return kwaruFilters.includes(filter) ? filter : 'pisangisasi';
  return !guruFilters.includes(filter) && !kwaruFilters.includes(filter) ? filter : 'kas-kelas';
}

export function formatLunasRange(months: number[]): string {
  const sorted = [...new Set(months)].sort((a, b) => a - b);
  if (sorted.length === 0) return 'Belum lunas';
  const parts: string[] = [];
  let start = sorted[0];
  let prev = sorted[0];
  for (let i = 1; i <= sorted.length; i++) {
    const curr = sorted[i];
    if (curr !== undefined && curr === prev + 1) {
      prev = curr;
      continue;
    }
    parts.push(start === prev ? monthShortNames[start - 1] : `${monthShortNames[start - 1]}-${monthShortNames[prev - 1]}`);
    start = curr ?? prev;
    prev = curr ?? prev;
  }
  return parts.join(', ');
}

export type MonthCursor = { year: number; month: number };

/** Bulan yang sedang dilihat (mulai bulan ini), dengan geser per n bulan. */
export function useMonthCursor() {
  const [cursor, setCursor] = useState<MonthCursor>(() => {
    const d = new Date();
    return { year: d.getFullYear(), month: d.getMonth() + 1 };
  });
  const shift = (months: number) =>
    setCursor((m) => {
      const d = new Date(m.year, m.month - 1 + months, 1);
      return { year: d.getFullYear(), month: d.getMonth() + 1 };
    });
  return [cursor, shift] as const;
}

export function currentMonthLabel(): string {
  const d = new Date();
  return `${monthShortNames[d.getMonth()]} ${d.getFullYear()}`;
}

/** Yang dibagikan halaman Rekap ke setiap bagian. */
export type RecapSectionProps = {
  recap: RecapData;
  /** Data rekap setelah filter blok/huruf (Waru) dan urut nama */
  filteredRecap: RecapData;
  filter: RecapFilter;
  reportTitle: string;
};
