import { useEffect, useMemo, useState } from 'react';
import { ChevronDown, Search } from 'lucide-react';
import { PageShell } from '../components/PageShell';
import { useAppData } from '../hooks/useAppData';
import { useAppMode } from '../hooks/useAppMode';
import { isKwaru } from '../lib/appScope';
import { letterFilterOptions, matchesLetterFilter, sortByName, type LetterFilter } from '../lib/nameFilters';
import { todayIsoDate } from '../lib/date';
import { getMonthInfo, toIsoLocalDate, type ContributionType, type SectionContext } from './contribution/shared';
import { KasKelasSection } from './contribution/KasKelasSection';
import { AmalJumatSection } from './contribution/AmalJumatSection';
import { PaguyubanSection } from './contribution/PaguyubanSection';
import { LksSection } from './contribution/LksSection';
import { GuruTabunganSection } from './contribution/GuruTabunganSection';
import { IbuSection } from './contribution/IbuSection';
import { TriwulanJamaahSection } from './contribution/TriwulanJamaahSection';
import { TabunganSection } from './contribution/TabunganSection';

const contributionTypes = [
  { value: 'kas-kelas' as const, label: 'Kas Kelas' },
  { value: 'tabungan' as const, label: 'Tabungan' },
  { value: 'amal-jumat' as const, label: 'Amal Jumat' },
  { value: 'paguyuban-ngaji' as const, label: 'Paguyuban Ngaji' },
  { value: 'lks' as const, label: 'LKS' },
];

const contributionTypesKwaruSiswa = [
  { value: 'triwulan-jamaah' as const, label: 'Triwulan' },
  { value: 'pisangisasi' as const, label: 'Pisangisasi' },
];

const contributionTypesGuru = [
  { value: 'tabungan-guru-bulanan' as const, label: 'Tabungan Bulanan' },
  { value: 'tabungan-guru-tw' as const, label: 'Tabungan TW' },
];

const contributionTypesIbu = [
  { value: 'ibu-kompor' as const, label: 'Kompor' },
  { value: 'ibu-kas' as const, label: 'Kas' },
];

/**
 * Halaman Iuran: pemilih jenis iuran, filter, dan navigasi periode.
 * Setiap jenis iuran adalah komponen sendiri di ./contribution/, dan hanya yang
 * sedang tampil yang terpasang (jadi hanya datanya yang dimuat).
 */
export function ContributionPage() {
  const { students: allStudents } = useAppData();
  const { mode } = useAppMode();
  const students = useMemo(() => allStudents.filter((s) => (s.category || 'siswa') === mode), [allStudents, mode]);
  
  const [contributionType, setContributionType] = useState<ContributionType>(() => {
    if (mode === 'guru') return 'tabungan-guru-bulanan';
    if (isKwaru) return 'triwulan-jamaah';
    return 'kas-kelas';
  });
  const [anchorDate, setAnchorDate] = useState(todayIsoDate());

  // Filter blok (Etan/Kulon) - hanya untuk kwaru
  const [blokFilter, setBlokFilter] = useState<'semua' | 'etan' | 'kulon' | 'lainnya'>('semua');
  const [hurufFilter, setHurufFilter] = useState<LetterFilter>('semua');
  const [studentSearch, setStudentSearch] = useState('');

  const studentsFiltered = useMemo(() => {
    let filtered = sortByName(students);
    const query = studentSearch.trim().toLowerCase();
    // Filter blok hanya untuk kwaru
    if (isKwaru && blokFilter !== 'semua') {
      filtered = filtered.filter((s) => s.blok === blokFilter);
    }
    if (query) {
      filtered = filtered.filter((s) => s.name.toLowerCase().includes(query));
    }
    // Filter huruf
    if (hurufFilter !== 'semua') {
      filtered = filtered.filter((s) => matchesLetterFilter(s.name, hurufFilter));
    }
    return filtered;
  }, [students, blokFilter, studentSearch, hurufFilter]);

  useEffect(() => {
    if (mode === 'guru' && !['tabungan-guru-bulanan','tabungan-guru-tw','ibu-kompor','ibu-kas'].includes(contributionType)) setContributionType(isKwaru ? 'ibu-kompor' : 'tabungan-guru-bulanan');
    else if (mode === 'siswa' && ['tabungan-guru-bulanan','tabungan-guru-tw','ibu-kompor','ibu-kas'].includes(contributionType)) setContributionType(isKwaru ? 'triwulan-jamaah' : 'kas-kelas');
  }, [mode, contributionType]);

  const monthInfo = useMemo(() => getMonthInfo(anchorDate), [anchorDate]);

  const handlePrevPeriod = () => {
    if (contributionType === 'kas-kelas') {
      setAnchorDate((prev) => {
        const date = new Date(`${prev}T00:00:00`);
        date.setDate(date.getDate() - 7);
        return toIsoLocalDate(date);
      });
    } else if (contributionType === 'amal-jumat') {
      setAnchorDate((prev) => {
        const date = new Date(`${prev}T00:00:00`);
        date.setDate(date.getDate() - 7);
        return toIsoLocalDate(date);
      });
    } else if (['paguyuban-ngaji','tabungan-guru-bulanan','ibu-kompor','ibu-kas'].includes(contributionType)) {
      setAnchorDate((prev) => {
        const date = new Date(`${prev}T00:00:00`);
        date.setMonth(date.getMonth() - 1);
        return toIsoLocalDate(date);
      });
    } else if (contributionType === 'tabungan-guru-tw') {
      setAnchorDate((prev) => {
        const date = new Date(`${prev}T00:00:00`);
        date.setMonth(date.getMonth() - 3);
        return toIsoLocalDate(date);
      });
    } else if (contributionType === 'triwulan-jamaah') {
      setAnchorDate((prev) => {
        const date = new Date(`${prev}T00:00:00`);
        date.setMonth(date.getMonth() - 3);
        return toIsoLocalDate(date);
      });
    }
  };

  const handleNextPeriod = () => {
    if (contributionType === 'kas-kelas') {
      setAnchorDate((prev) => {
        const date = new Date(`${prev}T00:00:00`);
        date.setDate(date.getDate() + 7);
        return toIsoLocalDate(date);
      });
    } else if (contributionType === 'amal-jumat') {
      setAnchorDate((prev) => {
        const date = new Date(`${prev}T00:00:00`);
        date.setDate(date.getDate() + 7);
        return toIsoLocalDate(date);
      });
    } else if (['paguyuban-ngaji','tabungan-guru-bulanan','ibu-kompor','ibu-kas'].includes(contributionType)) {
      setAnchorDate((prev) => {
        const date = new Date(`${prev}T00:00:00`);
        date.setMonth(date.getMonth() + 1);
        return toIsoLocalDate(date);
      });
    } else if (contributionType === 'tabungan-guru-tw') {
      setAnchorDate((prev) => {
        const date = new Date(`${prev}T00:00:00`);
        date.setMonth(date.getMonth() + 3);
        return toIsoLocalDate(date);
      });
    } else if (contributionType === 'triwulan-jamaah') {
      setAnchorDate((prev) => {
        const date = new Date(`${prev}T00:00:00`);
        date.setMonth(date.getMonth() + 3);
        return toIsoLocalDate(date);
      });
    }
  };

  const typesToShow = mode === 'guru' ? (isKwaru ? contributionTypesIbu : contributionTypesGuru) : (isKwaru ? contributionTypesKwaruSiswa : contributionTypes);
  const currentTypeLabel = typesToShow.find((t) => t.value === contributionType)?.label || '';

  const ctx: SectionContext = { students, studentsFiltered, anchorDate, monthInfo, onPrev: handlePrevPeriod, onNext: handleNextPeriod };

  return (
    <PageShell title="Iuran" description={mode === 'guru' ? (isKwaru ? 'Catat iuran ibu-ibu.' : 'Catat iuran guru.') : (isKwaru ? 'Catat iuran jamaah untuk berbagai jenis iuran.' : 'Catat iuran siswa untuk berbagai jenis iuran.')}>
      <div className="space-y-3">
        {/* Jenis Iuran: <select> bawaan, menutup sendiri dan nyaman di HP */}
        <label className="relative block">
          <span className="sr-only">Jenis iuran</span>
          <select
            value={contributionType}
            onChange={(e) => setContributionType(e.target.value as ContributionType)}
            aria-label={currentTypeLabel}
            className="h-12 w-full appearance-none rounded-2xl border border-brand-200 bg-brand-50 pl-4 pr-10 text-sm font-semibold text-brand-900 shadow-soft"
          >
            {typesToShow.map((type) => (
              <option key={type.value} value={type.value}>{type.label}</option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-3 top-3.5 h-5 w-5 text-slate-500" strokeWidth={2} />
        </label>

        {/* Filter Blok & Huruf - hanya kwaru + siswa */}
        {mode === 'siswa' && isKwaru && (
          <div className="space-y-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" strokeWidth={2} />
              <input
                type="search"
                value={studentSearch}
                onChange={(e) => setStudentSearch(e.target.value)}
                placeholder="Cari jamaah"
                className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100"
              />
            </div>
            {/* Filter Blok - hanya untuk kwaru */}
            {isKwaru && (
              <div className="flex gap-2">
                {(['semua', 'etan', 'kulon', 'lainnya'] as const).map((b) => (
                  <button
                    key={b}
                    type="button"
                    onClick={() => setBlokFilter(b)}
                    className={`flex-1 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                      blokFilter === b
                        ? 'bg-brand-600 text-white'
                        : 'border border-slate-200 bg-white text-slate-700'
                    }`}
                  >
                    {b === 'semua' ? 'Semua Blok' : b === 'etan' ? 'Etan' : b === 'kulon' ? 'Kulon' : 'Lainnya'}
                  </button>
                ))}
              </div>
            )}
            {/* Filter Huruf */}
            <div className="flex gap-2">
              {letterFilterOptions.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setHurufFilter(option.value)}
                  className={`flex-1 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                    hurufFilter === option.value
                      ? 'bg-brand-600 text-white'
                      : 'border border-slate-200 bg-white text-slate-700'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {contributionType === 'kas-kelas' && <KasKelasSection ctx={ctx} />}
        {contributionType === 'amal-jumat' && <AmalJumatSection ctx={ctx} />}
        {contributionType === 'paguyuban-ngaji' && <PaguyubanSection ctx={ctx} />}
        {contributionType === 'lks' && <LksSection ctx={ctx} />}
        {contributionType === 'tabungan-guru-bulanan' && <GuruTabunganSection key="bulanan" ctx={ctx} kind="bulanan" />}
        {contributionType === 'tabungan-guru-tw' && <GuruTabunganSection key="tw" ctx={ctx} kind="tw" />}
        {contributionType === 'ibu-kompor' && <IbuSection key="kompor" ctx={ctx} kind="kompor" />}
        {contributionType === 'ibu-kas' && <IbuSection key="kas" ctx={ctx} kind="kas" />}
        {contributionType === 'triwulan-jamaah' && <TriwulanJamaahSection ctx={ctx} />}
        {(contributionType === 'tabungan' || contributionType === 'pisangisasi') && (
          <TabunganSection key={contributionType} ctx={ctx} contributionType={contributionType} />
        )}
      </div>
    </PageShell>
  );
}
