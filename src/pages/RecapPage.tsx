import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Printer } from 'lucide-react';
import { InfoCard } from '../components/InfoCard';
import { PageShell } from '../components/PageShell';
import { PinjamanNotesSection } from '../components/PinjamanNotesSection';
import { BukuMuridSection } from '../components/BukuMuridSection';
import { PrintReport } from '../components/PrintReport';
import { useAppMode } from '../hooks/useAppMode';
import { useNotes } from '../hooks/useNotes';
import { recapApi, type Note, type PinjamanDetails, type RecapData } from '../services/api';
import { mapContributionTypeToApi } from '../lib/apiHelpers';
import { isKwaru } from '../lib/appScope';
import { formatCurrency } from '../lib/format';
import { letterFilterOptions, matchesLetterFilter, sortByName, type LetterFilter } from '../lib/nameFilters';
import { currentMonthLabel, normalizeFilter, type RecapFilter, type RecapSectionProps } from './recap/shared';
import { GuruRecapSection } from './recap/GuruRecapSection';
import { TabunganRecapSection } from './recap/TabunganRecapSection';
import { PaguyubanRecapSection } from './recap/PaguyubanRecapSection';
import { KasRecapSection } from './recap/KasRecapSection';
import { PerSiswaRecapSection } from './recap/PerSiswaRecapSection';

function reportTitleFor(filter: RecapFilter, mode: 'siswa' | 'guru'): string {
  if (isKwaru && filter === 'triwulan-jamaah') return 'Rekap Sodaqoh Tri Wulan Kelompok Waru';
  if (isKwaru && filter === 'pisangisasi') return 'Rekap Sodaqoh Pisangisasi Kelompok Waru';
  return mode === 'guru' ? 'Rekap Guru' : 'Rekap Kelas';
}

/**
 * Halaman Rekap: pemilih jenis rekap, muat ulang/PDF, filter Waru dan kartu ringkasan.
 * Isi tiap jenis rekap (beserta laporan cetaknya) ada di ./recap/ dan hanya dipasang saat tampil.
 */
export function RecapPage() {
  const { mode } = useAppMode();
  const [selectedFilter, setSelectedFilter] = useState<RecapFilter>('kas-kelas');
  const filter = normalizeFilter(selectedFilter, mode);
  const [recap, setRecap] = useState<RecapData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshState, setRefreshState] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [refreshMessage, setRefreshMessage] = useState('');
  const loadedModeRef = useRef(mode);

  // Filter blok & huruf (Waru)
  const [blokFilter, setBlokFilter] = useState<'semua' | 'etan' | 'kulon' | 'lainnya'>('semua');
  const [hurufFilter, setHurufFilter] = useState<LetterFilter>('semua');

  // Catatan pinjaman (di bawah halaman, tidak ikut dicetak)
  const rekapNotes = useNotes('pinjaman', 'all', !isKwaru);
  const toggleLunas = (note: Note, lunas: boolean) =>
    rekapNotes.updateNote(note.id, note.text, { ...(note.details as PinjamanDetails), lunas });

  const pageDescription = mode === 'guru'
    ? (isKwaru ? 'Rekap tabungan per ibu-ibu.' : 'Rekap tabungan per guru.')
    : isKwaru ? 'Rekap sodaqoh per jamaah.' : 'Rekap kas per siswa dan total kas kelas.';

  useEffect(() => {
    let cancelled = false;
    // Ganti mode (guru <-> siswa): buang data lama supaya daftar siswa tidak sempat tampil di mode guru
    if (loadedModeRef.current !== mode) {
      loadedModeRef.current = mode;
      setRecap(null);
    }
    setLoading(true);
    setError(null);
    recapApi
      .getData(mapContributionTypeToApi(filter))
      .then((data) => { if (!cancelled) setRecap(data); })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : 'Failed to load recap');
        console.error('Failed to load recap:', err);
      })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [filter, mode]);

  const filteredRecap = useMemo(() => {
    if (!recap) return null;
    let rows = sortByName(recap.perStudent);
    if (isKwaru && blokFilter !== 'semua') rows = rows.filter((s) => s.blok === blokFilter);
    if (hurufFilter !== 'semua') rows = rows.filter((s) => matchesLetterFilter(s.name, hurufFilter));
    return { ...recap, perStudent: rows };
  }, [recap, blokFilter, hurufFilter]);

  const handleRefresh = async () => {
    setRefreshState('loading');
    setRefreshMessage('');
    try {
      setRecap(await recapApi.getData(mapContributionTypeToApi(filter)));
      setRefreshState('success');
      setRefreshMessage('Data berhasil dimuat');
      setTimeout(() => {
        setRefreshState('idle');
        setRefreshMessage('');
      }, 2000);
    } catch (err) {
      setRefreshState('error');
      setRefreshMessage(err instanceof Error ? err.message : 'Gagal memuat data');
    }
  };

  // Kerangka seukuran isi asli selama memuat, supaya halaman tidak melompat saat data datang
  if (!recap || !filteredRecap) {
    if (error && !loading) {
      return (
        <PageShell title="Rekap" description={pageDescription}>
          <div className="flex flex-col items-center justify-center py-12">
            <p className="mb-4 text-red-600">{error}</p>
            <button onClick={handleRefresh} className="rounded-lg bg-brand-600 px-4 py-2 text-white">Coba Lagi</button>
          </div>
        </PageShell>
      );
    }
    return (
      <PageShell title="Rekap" description={pageDescription}>
        <div className="grid animate-pulse gap-3" aria-busy="true" aria-label="Memuat data">
          <div className="h-11 rounded-2xl bg-slate-200" />
          <div className="grid grid-cols-2 gap-3">
            <div className="h-20 rounded-2xl bg-slate-200" />
            <div className="h-20 rounded-2xl bg-slate-200" />
          </div>
          <div className="h-72 rounded-2xl bg-slate-200" />
        </div>
      </PageShell>
    );
  }

  const sectionProps: RecapSectionProps = { recap, filteredRecap, filter, reportTitle: reportTitleFor(filter, mode) };
  const isKasLike = filter === 'kas-kelas' || filter === 'pisangisasi' || filter === 'triwulan-jamaah';

  return (
    <PageShell title="Rekap" description={pageDescription}>
      <div className="grid gap-3">
        <div className="flex gap-2">
          <label className="relative flex-1">
            <span className="sr-only">Jenis rekap</span>
            <select
              value={filter}
              onChange={(e) => setSelectedFilter(e.target.value as RecapFilter)}
              className="h-11 w-full appearance-none rounded-2xl border border-brand-200 bg-brand-50 pl-4 pr-10 text-sm font-semibold text-brand-900 shadow-soft"
            >
              {mode === 'guru' ? (
                <>
                  <option value="tabungan-guru-bulanan">Tabungan Bulanan</option>
                  <option value="tabungan-guru-tw">Tabungan TW</option>
                </>
              ) : isKwaru ? (
                <>
                  <option value="pisangisasi">Pisangisasi</option>
                  <option value="triwulan-jamaah">Triwulan</option>
                </>
              ) : (
                <>
                  <option value="buku-murid">Buku Murid (akhir bulan)</option>
                  <option value="kas-kelas">Kas Kelas</option>
                  <option value="tabungan">Tabungan</option>
                  <option value="amal-jumat">Amal Jumat</option>
                  <option value="paguyuban-ngaji">Paguyuban Ngaji</option>
                  <option value="lks">LKS</option>
                </>
              )}
            </select>
            <ChevronDown className="pointer-events-none absolute right-3 top-3 h-5 w-5 text-slate-400" strokeWidth={2} />
          </label>
          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshState === 'loading'}
            className="flex h-11 items-center rounded-xl bg-brand-600 px-4 text-sm font-semibold text-white disabled:opacity-50"
          >
            {refreshState === 'loading' ? 'Memuat...' : 'Muat Ulang'}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="flex h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 shadow-soft"
          >
            <Printer className="h-4 w-4" strokeWidth={2} />
            PDF
          </button>
        </div>

        {refreshMessage && (
          <div className={`rounded-xl p-3 text-sm ${refreshState === 'success' ? 'bg-emerald-50 text-emerald-800' : refreshState === 'error' ? 'bg-rose-50 text-rose-800' : 'bg-slate-50 text-slate-800'}`}>
            {refreshMessage}
          </div>
        )}

        {/* Kartu ringkasan (Tabungan dan Waru punya kartu sendiri di bagiannya) */}
        {mode === 'guru' ? (
          <div className="grid grid-cols-2 gap-3">
            <InfoCard title="Total Tabungan Guru" value={formatCurrency(recap.totalKasMasuk)} />
            <InfoCard title="Saldo Guru" value={formatCurrency(recap.saldoKelas)} tone="brand" />
            <InfoCard title="Pemasukan Lain Guru" value={formatCurrency(recap.totalPemasukanLain)} />
            <InfoCard title="Pengeluaran Guru" value={formatCurrency(recap.totalPengeluaran)} />
          </div>
        ) : !isKwaru && filter !== 'tabungan' ? (
          <div className="grid grid-cols-2 gap-3">
            <InfoCard title="Total Kas Masuk" value={formatCurrency(recap.totalKasMasuk)} />
            <InfoCard title="Saldo Kelas" value={formatCurrency(recap.saldoKelas)} tone="brand" />
            <InfoCard title="Pemasukan Lain" value={formatCurrency(recap.totalPemasukanLain)} />
            <InfoCard title="Pengeluaran" value={formatCurrency(recap.totalPengeluaran)} />
          </div>
        ) : null}

        {/* Filter blok & huruf - hanya Waru, mode jamaah */}
        {mode === 'siswa' && isKwaru && (
          <div className="space-y-2">
            <div className="flex gap-2">
              {(['semua', 'etan', 'kulon', 'lainnya'] as const).map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => setBlokFilter(b)}
                  aria-pressed={blokFilter === b}
                  className={`flex-1 rounded-xl px-3 py-2 text-xs font-semibold transition ${blokFilter === b ? 'bg-brand-600 text-white' : 'border border-slate-200 bg-white text-slate-700'}`}
                >
                  {b === 'semua' ? 'Semua Blok' : b === 'etan' ? 'Etan' : b === 'kulon' ? 'Kulon' : 'Lainnya'}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              {letterFilterOptions.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setHurufFilter(option.value)}
                  aria-pressed={hurufFilter === option.value}
                  className={`flex-1 rounded-xl px-3 py-2 text-xs font-semibold transition ${hurufFilter === option.value ? 'bg-brand-600 text-white' : 'border border-slate-200 bg-white text-slate-700'}`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Satu bagian sesuai jenis rekap; key memasang ulang bagian saat jenis berganti */}
        {mode === 'guru' ? (
          <GuruRecapSection key={filter} {...sectionProps} />
        ) : filter === 'tabungan' ? (
          <TabunganRecapSection {...sectionProps} />
        ) : filter === 'paguyuban-ngaji' ? (
          <PaguyubanRecapSection {...sectionProps} />
        ) : filter === 'buku-murid' ? (
          <>
            <PrintReport title={sectionProps.reportTitle} period={currentMonthLabel()} rows={filteredRecap.perStudent} />
            <BukuMuridSection kasRecap={recap} />
          </>
        ) : isKasLike ? (
          <KasRecapSection key={filter} {...sectionProps} />
        ) : (
          <PerSiswaRecapSection key={filter} {...sectionProps} />
        )}

        {/* Catatan pinjaman: urusan pribadi guru di aplikasi Kas Kelas, tidak tampil di Waru */}
        {!isKwaru && (
          <PinjamanNotesSection
            notes={rekapNotes.notes}
            loading={rekapNotes.loading}
            onAdd={rekapNotes.addNote}
            onToggleLunas={toggleLunas}
            onUpdate={(note, text, details) => rekapNotes.updateNote(note.id, text, details)}
            onDelete={rekapNotes.removeNote}
          />
        )}
      </div>
    </PageShell>
  );
}
