import { useEffect, useMemo, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { InfoCard } from '../../components/InfoCard';
import { RecapTable } from '../../components/RecapTable';
import { PrintReport } from '../../components/PrintReport';
import { contributionsApi } from '../../services/api';
import { mapContributionTypeToApi } from '../../lib/apiHelpers';
import { isKwaru } from '../../lib/appScope';
import { evenShare, formatCurrency } from '../../lib/format';
import { monthShortNames, triwulanRanges, useMonthCursor, type RecapSectionProps } from './shared';
import { EmptyRow, RecapCard, RecapMonthNav, ViewToggle } from './RecapMonthNav';

type Row = { id: string; name: string; paidDays: number; total: number };

/** Rekap Kas Kelas (Kas Baru / Kas Akhir Siswa), serta Pisangisasi & Triwulan di Waru. */
export function KasRecapSection({ recap, filteredRecap, filter, reportTitle }: RecapSectionProps) {
  const [kasView, setKasView] = useState<'per-siswa' | 'total-kas'>('per-siswa');
  const [detailOpen, setDetailOpen] = useState(false);
  const [kasBaruView, setKasBaruView] = useState<'total' | 'bulanan'>('total');
  const [month, shiftMonth] = useMonthCursor();
  const [monthly, setMonthly] = useState<Row[]>([]);
  const [monthlyLoading, setMonthlyLoading] = useState(false);

  // Waru selalu melihat per periode (tahun untuk Pisangisasi, triwulan untuk Triwulan)
  const showMonthly = isKwaru || kasBaruView === 'bulanan';
  const triwulan = Math.floor((month.month - 1) / 3) + 1;
  const step = filter === 'pisangisasi' ? 12 : filter === 'triwulan-jamaah' ? 3 : 1;

  useEffect(() => {
    if (!showMonthly) return;
    let cancelled = false;
    const apiType = mapContributionTypeToApi(filter);
    const mm = String(month.month).padStart(2, '0');
    const lastDay = String(new Date(month.year, month.month, 0).getDate()).padStart(2, '0');
    const query =
      filter === 'triwulan-jamaah'
        ? { contributionType: apiType, periodMonth: triwulan, periodYear: month.year }
        : filter === 'pisangisasi'
          ? { contributionType: apiType, dateFrom: `${month.year}-01-01`, dateTo: `${month.year}-12-31` }
          : { contributionType: apiType, dateFrom: `${month.year}-${mm}-01`, dateTo: `${month.year}-${mm}-${lastDay}` };
    setMonthlyLoading(true);
    contributionsApi
      .getAll(query)
      .then((data) => {
        if (cancelled) return;
        const byStudent = new Map<string, { count: number; total: number }>();
        data.forEach((c) => {
          const cur = byStudent.get(c.studentId) || { count: 0, total: 0 };
          cur.count += 1;
          cur.total += c.nominal;
          byStudent.set(c.studentId, cur);
        });
        setMonthly(recap.perStudent.map((s) => {
          const v = byStudent.get(s.id) || { count: 0, total: 0 };
          return { id: s.id, name: s.name, paidDays: v.count, total: v.total };
        }));
      })
      .catch((err) => console.error('Failed to load kas bulanan:', err))
      .finally(() => { if (!cancelled) setMonthlyLoading(false); });
    return () => { cancelled = true; };
  }, [showMonthly, filter, month, triwulan, recap]);

  // Ikuti filter blok/huruf Waru dan urutan nama
  const filteredMonthly = useMemo(() => {
    const order = new Map(filteredRecap.perStudent.map((s, i) => [s.id, i]));
    return monthly.filter((row) => order.has(row.id)).sort((a, b) => order.get(a.id)! - order.get(b.id)!);
  }, [monthly, filteredRecap]);

  const periodLabel =
    filter === 'pisangisasi' ? `Tahun ${month.year}`
      : filter === 'triwulan-jamaah' ? `TW ${triwulan} ${month.year} (${triwulanRanges[triwulan - 1]})`
        : `${monthShortNames[month.month - 1]} ${month.year}`;
  const navLabel =
    filter === 'pisangisasi' ? String(month.year)
      : filter === 'triwulan-jamaah' ? `TW ${triwulan} - ${month.year}`
        : `${monthShortNames[month.month - 1]} ${month.year}`;

  const printRows = isKwaru ? filteredMonthly : filteredRecap.perStudent;
  const kwaruTotal = filteredMonthly.reduce((sum, row) => sum + row.total, 0);
  const n = filteredRecap.perStudent.length;

  return (
    <>
      <PrintReport title={reportTitle} period={periodLabel} rows={printRows} />

      {isKwaru && (
        <InfoCard title={`Total ${filter === 'pisangisasi' ? 'Pisangisasi' : 'Triwulan'}`} value={formatCurrency(kwaruTotal)} tone="brand" />
      )}

      {!isKwaru && (
        <label className="relative block">
          <span className="sr-only">Tampilan kas</span>
          <select
            value={kasView}
            onChange={(e) => setKasView(e.target.value as 'per-siswa' | 'total-kas')}
            className="h-11 w-full appearance-none rounded-2xl border border-brand-200 bg-brand-50 pl-4 pr-10 text-sm font-semibold text-brand-900 shadow-soft"
          >
            <option value="per-siswa">Kas Baru</option>
            <option value="total-kas">Kas Akhir Siswa</option>
          </select>
          <ChevronDown className="pointer-events-none absolute right-3 top-3 h-5 w-5 text-slate-400" strokeWidth={2} />
        </label>
      )}

      {!isKwaru && kasView === 'total-kas' ? (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-soft">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <h3 className="text-base font-semibold text-slate-900">Kas Akhir Siswa</h3>
            <button
              type="button"
              onClick={() => setDetailOpen(!detailOpen)}
              aria-pressed={detailOpen}
              className={`flex h-8 items-center gap-2 rounded-full border px-3 text-xs font-semibold transition ${detailOpen ? 'border-brand-600 bg-brand-600 text-white' : 'border-slate-200 bg-white text-slate-600'}`}
            >
              {detailOpen ? 'DETAIL' : 'RINGKAS'}
            </button>
          </div>
          <table className="w-full">
            <thead className="border-b border-slate-100 bg-slate-50 text-left text-xs font-medium uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">No</th>
                <th className="px-4 py-3 font-medium">Nama</th>
                {detailOpen && (
                  <>
                    <th className="px-4 py-3 text-right font-medium">Kas Siswa</th>
                    <th className="px-4 py-3 text-right font-medium">+ Pemasukan</th>
                    <th className="px-4 py-3 text-right font-medium">− Pengeluaran</th>
                  </>
                )}
                <th className="px-4 py-3 text-right font-medium">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredRecap.perStudent.map((student, index) => {
                // Bagi rata tanpa selisih: sisa rupiah diberikan ke siswa paling atas
                const pemasukan = evenShare(recap.totalPemasukanLain, n, index);
                const pengeluaran = evenShare(recap.totalPengeluaran, n, index);
                return (
                  <tr key={student.id} className="odd:bg-white even:bg-emerald-50">
                    <td className="px-4 py-3 text-slate-500">{index + 1}</td>
                    <td className="truncate px-4 py-3 font-medium text-slate-900">{student.name}</td>
                    {detailOpen && (
                      <>
                        <td className="px-4 py-3 text-right text-slate-600">{formatCurrency(student.total)}</td>
                        <td className="px-4 py-3 text-right text-slate-600">+{formatCurrency(pemasukan)}</td>
                        <td className="px-4 py-3 text-right text-slate-600">−{formatCurrency(pengeluaran)}</td>
                      </>
                    )}
                    <td className="truncate px-4 py-3 text-right font-semibold text-brand-700">{formatCurrency(student.total + pemasukan - pengeluaran)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {n === 0 && <EmptyRow text="Belum ada data siswa" />}
        </div>
      ) : (
        <>
          {!isKwaru && (
            <ViewToggle value={kasBaruView} onChange={setKasBaruView} options={[['total', 'Total Kas'], ['bulanan', 'Kas Per Bulan']]} />
          )}
          {!showMonthly ? (
            <RecapCard title="Per Siswa — Total">
              {n === 0 ? <EmptyRow text="Belum ada data siswa" /> : <RecapTable rows={filteredRecap.perStudent} showPaidDays />}
            </RecapCard>
          ) : (
            <RecapCard header={<RecapMonthNav label={navLabel} onPrev={() => shiftMonth(-step)} onNext={() => shiftMonth(step)} />}>
              {monthlyLoading ? <EmptyRow text="Memuat..." /> : <RecapTable rows={filteredMonthly} showPaidDays={!isKwaru} totalLabel="Nominal" />}
            </RecapCard>
          )}
        </>
      )}
    </>
  );
}
