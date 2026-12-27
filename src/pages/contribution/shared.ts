import { formatDisplayDate } from '../../lib/date';
import type { Student } from '../../services/api';

export type ContributionType = 'kas-kelas' | 'amal-jumat' | 'paguyuban-ngaji' | 'tabungan' | 'lks' | 'tabungan-guru-bulanan' | 'tabungan-guru-tw' | 'ibu-kompor' | 'ibu-kas' | 'triwulan-jamaah' | 'pisangisasi';
export type WeekDayKey = 'senin' | 'selasa' | 'rabu' | 'kamis';
export type SemesterNumber = 1 | 2;

export const weekDays: Array<{ key: WeekDayKey; label: string }> = [
  { key: 'senin', label: 'Sen' },
  { key: 'selasa', label: 'Sel' },
  { key: 'rabu', label: 'Rab' },
  { key: 'kamis', label: 'Kam' },
];

export const semesterOptions: Array<{ value: SemesterNumber; label: string }> = [
  { value: 1, label: 'Semester 1' },
  { value: 2, label: 'Semester 2' },
];

export const twOptions = [
  { value: 1, label: 'Triwulan 1' },
  { value: 2, label: 'Triwulan 2' },
  { value: 3, label: 'Triwulan 3' },
  { value: 4, label: 'Triwulan 4' },
];

export function toIsoLocalDate(date: Date): string {
  if (isNaN(date.getTime())) {
    return '';
  }

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getMonday(date: Date): Date {
  if (isNaN(date.getTime())) {
    return new Date(NaN);
  }

  const result = new Date(date);
  const day = result.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  result.setDate(result.getDate() + diff);
  return result;
}

export function getWeekDates(anchorDateIso: string): Record<WeekDayKey, string> {
  const monday = getMonday(new Date(`${anchorDateIso}T00:00:00`));
  return {
    senin: toIsoLocalDate(monday),
    selasa: toIsoLocalDate(new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 1)),
    rabu: toIsoLocalDate(new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 2)),
    kamis: toIsoLocalDate(new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 3)),
  };
}

export function formatWeekRange(weekDates: Record<WeekDayKey, string>): string {
  return `${formatDisplayDate(weekDates.senin)} - ${formatDisplayDate(weekDates.kamis)}`;
}

export function getFriday(dateIso: string): string {
  const date = new Date(`${dateIso}T00:00:00`);
  const day = date.getDay();
  const diff = day === 0 ? -2 : 5 - day;
  const friday = new Date(date.getFullYear(), date.getMonth(), date.getDate() + diff);
  return toIsoLocalDate(friday);
}

export function getMonthInfo(dateIso: string): { year: number; month: number; monthName: string } {
  const date = new Date(`${dateIso}T00:00:00`);
  const year = date.getFullYear();
  const month = date.getMonth();
  const monthName = new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(date);
  return { year, month, monthName };
}

/** Yang dibagikan halaman Iuran ke setiap bagian (jenis iuran). */
export type SectionContext = {
  students: Student[];
  studentsFiltered: Student[];
  anchorDate: string;
  monthInfo: { year: number; month: number; monthName: string };
  onPrev: () => void;
  onNext: () => void;
};
