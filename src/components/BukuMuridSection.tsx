import { useEffect, useMemo, useState } from 'react';
import { Check, ChevronLeft, ChevronRight } from 'lucide-react';
import { formatCurrency } from '../lib/format';
import { handoverApi, recapApi, type RecapData } from '../services/api';
import { sortByName } from '../lib/nameFilters';

const monthNames = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

type BukuMuridSectionProps = {
  /** Rekap Kas Kelas (dimuat halaman Rekap) */
  kasRecap: RecapData;
};

/**
 * Daftar akhir bulan untuk menyalin ke buku murid: kas akhir dan tabungan akhir
 * per anak, dengan satu centang "sudah ditulis" yang disimpan online per bulan.
 */
export function BukuMuridSection({ kasRecap }: BukuMuridSectionProps) {
  const [month, setMonth] = useState(() => {
    const d = new Date();
    return { year: d.getFullYear(), month: d.getMonth() + 1 };
  });
  const [tabungan, setTabungan] = useState<RecapData | null>(null);
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [loadingChecks, setLoadingChecks] = useState(true);
  const [hideDone, setHideDone] = useState(false);
  const [error, setError] = useState('');

  const prefix = `buku-murid:${month.year}-${String(month.month).padStart(2, '0')}:`;

  useEffect(() => {
    let cancelled = false;
    recapApi.getData('tabungan')
      .then((data) => { if (!cancelled) setTabungan(data); })
      .catch(() => { if (!cancelled) setError('Gagal memuat tabungan.'); });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoadingChecks(true);
    setChecked(new Set());
    handoverApi.listByPrefix(prefix)
      .then((markers) => {
        if (cancelled) return;
        setChecked(new Set(markers.filter((m) => m.handedOver).map((m) => m.markerKey.slice(prefix.length))));
      })
      .catch(() => { if (!cancelled) setError('Gagal memuat centang.'); })
      .finally(() => { if (!cancelled) setLoadingChecks(false); });
    return () => { cancelled = true; };
  }, [prefix]);

  // Kas akhir = kas yang dibayar anak + bagian rata pemasukan lain - bagian rata pengeluaran
  // (sama dengan "Kas Akhir Siswa"; sisa rupiah dibagikan ke anak paling atas supaya tidak selisih)
  const rows = useMemo(() => {
    const students = sortByName(kasRecap.perStudent);
    const n = students.length;
    const share = (total: number, i: number) => (n > 0 ? Math.floor(total / n) + (i < total % n ? 1 : 0) : 0);
    const tabunganById = new Map((tabungan?.perStudent ?? []).map((s) => [s.id, s.total]));
    return students.map((s, i) => ({
      id: s.id,
      name: s.name,
      kasAkhir: s.total + share(kasRecap.totalPemasukanLain, i) - share(kasRecap.totalPengeluaran, i),
      tabunganAkhir: tabunganById.get(s.id) ?? 0,
    }));
  }, [kasRecap, tabungan]);

  const doneCount = rows.filter((r) => checked.has(r.id)).length;
  const visible = hideDone ? rows.filter((r) => !checked.has(r.id)) : rows;

  const toggle = async (id: string) => {
    const next = !checked.has(id);
    setChecked((prev) => {
      const copy = new Set(prev);
      if (next) copy.add(id); else copy.delete(id);
      return copy;
    });
    try {
      await handoverApi.upsert(prefix + id, next);
      setError('');
    } catch {
      // Kembalikan kalau gagal tersimpan
      setChecked((prev) => {
        const copy = new Set(prev);
        if (next) copy.delete(id); else copy.add(id);
        return copy;
      });
      setError('Centang gagal disimpan. Coba lagi.');
    }
  };

  const shift = (delta: number) =>
    setMonth((m) => {
      const d = new Date(m.year, m.month - 1 + delta, 1);
      return { year: d.getFullYear(), month: d.getMonth() + 1 };
    });

  return (
    <div className="space-y-3">
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-soft">
        <div className="flex items-center justify-between">
          <button type="button" onClick={() => shift(-1)} aria-label="Bulan sebelumnya" className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-600"><ChevronLeft className="h-5 w-5" /></button>
          <p className="text-sm font-semibold text-slate-900">{monthNames[month.month - 1]} {month.year}</p>
          <button type="button" onClick={() => shift(1)} aria-label="Bulan berikutnya" className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-600"><ChevronRight className="h-5 w-5" /></button>
        </div>
        <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3">
          <p className="text-sm text-slate-600">
            <span className="font-semibold text-brand-700">{doneCount}</span> dari {rows.length} sudah ditulis
          </p>
          <label className="flex items-center gap-2 text-xs text-slate-600">
            <input type="checkbox" checked={hideDone} onChange={(e) => setHideDone(e.target.checked)} className="h-4 w-4 accent-brand-600" />
            Sembunyikan yang sudah
          </label>
        </div>
        <p className="mt-2 text-xs text-slate-400">Saldo yang tampil adalah saldo saat ini. Ketuk kartu anak setelah ditulis di bukunya.</p>
        {error && <p className="mt-2 text-xs text-rose-600">{error}</p>}
      </div>

      {loadingChecks || !tabungan ? (
        <p className="py-8 text-center text-sm text-slate-500">Memuat...</p>
      ) : visible.length === 0 ? (
        <p className="py-8 text-center text-sm text-slate-500">{rows.length === 0 ? 'Belum ada data siswa.' : 'Semua sudah ditulis.'}</p>
      ) : (
        <div className="grid gap-2">
          {visible.map((r) => {
            const done = checked.has(r.id);
            return (
              <button
                key={r.id}
                type="button"
                onClick={() => toggle(r.id)}
                aria-pressed={done}
                className={`flex w-full items-center gap-3 rounded-2xl border p-3 text-left shadow-soft transition ${done ? 'border-emerald-200 bg-emerald-50/60 opacity-70' : 'border-slate-200 bg-white'}`}
              >
                <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${done ? 'bg-brand-600 text-white' : 'border-2 border-slate-300'}`}>
                  {done && <Check className="h-4 w-4" strokeWidth={3} />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-slate-900">{r.name}</span>
                  <span className="mt-1 grid grid-cols-2 gap-2 text-xs text-slate-500">
                    <span>Kas akhir<span className="block text-sm font-semibold text-slate-900">{formatCurrency(r.kasAkhir)}</span></span>
                    <span>Tabungan akhir<span className="block text-sm font-semibold text-brand-700">{formatCurrency(r.tabunganAkhir)}</span></span>
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
