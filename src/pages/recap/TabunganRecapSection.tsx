import { useEffect, useState } from 'react';
import { InfoCard } from '../../components/InfoCard';
import { RecapTable } from '../../components/RecapTable';
import { PrintReport } from '../../components/PrintReport';
import { contributionsApi } from '../../services/api';
import { formatCurrency } from '../../lib/format';
import { monthShortNames, useMonthCursor, type RecapSectionProps } from './shared';
import { EmptyRow, RecapCard, RecapMonthNav, ViewToggle } from './RecapMonthNav';

export function TabunganRecapSection({ recap, filteredRecap, reportTitle }: RecapSectionProps) {
  const [view, setView] = useState<'total' | 'bulanan'>('total');
  const [month, shiftMonth] = useMonthCursor();
  const [monthly, setMonthly] = useState<Array<{ id: string; name: string; total: number }>>([]);
  const [monthlyLoading, setMonthlyLoading] = useState(false);

  useEffect(() => {
    if (view !== 'bulanan') return;
    let cancelled = false;
    const mm = String(month.month).padStart(2, '0');
    const lastDay = new Date(month.year, month.month, 0).getDate();
    setMonthlyLoading(true);
    contributionsApi
      .getAll({ contributionType: 'tabungan', dateFrom: `${month.year}-${mm}-01`, dateTo: `${month.year}-${mm}-${String(lastDay).padStart(2, '0')}` })
      .then((data) => {
        if (cancelled) return;
        const net = new Map<string, number>();
        data.forEach((c) => net.set(c.studentId, (net.get(c.studentId) || 0) + c.nominal));
        setMonthly(recap.perStudent.map((s) => ({ id: s.id, name: s.name, total: net.get(s.id) || 0 })));
      })
      .catch((err) => console.error('Failed to load tabungan bulanan:', err))
      .finally(() => { if (!cancelled) setMonthlyLoading(false); });
    return () => { cancelled = true; };
  }, [view, month, recap]);

  const monthLabel = `${monthShortNames[month.month - 1]} ${month.year}`;

  return (
    <>
      <PrintReport
        title={reportTitle}
        period={view === 'bulanan' ? monthLabel : 'Saldo terkini'}
        rows={view === 'bulanan' ? monthly : filteredRecap.perStudent}
      />
      <div className="grid grid-cols-2 gap-3">
        <InfoCard title="Total Tabungan Masuk" value={formatCurrency(recap.totalTabunganMasuk)} />
        <InfoCard title="Total Penarikan Tabungan" value={formatCurrency(recap.totalTabunganPenarikan)} />
        <div className="col-span-2">
          <InfoCard title="Saldo Tabungan Terkini" value={formatCurrency(recap.totalTabunganMasuk - recap.totalTabunganPenarikan)} tone="brand" />
        </div>
      </div>
      <ViewToggle value={view} onChange={setView} options={[['total', 'Total Tabungan'], ['bulanan', 'Tabungan Per Bulan']]} />
      {view === 'total' ? (
        <RecapCard title="Per Siswa — Total">
          {filteredRecap.perStudent.length === 0
            ? <EmptyRow text="Belum ada data siswa" />
            : <RecapTable rows={filteredRecap.perStudent} totalLabel="Saldo" />}
        </RecapCard>
      ) : (
        <RecapCard header={<RecapMonthNav label={monthLabel} onPrev={() => shiftMonth(-1)} onNext={() => shiftMonth(1)} />}>
          {monthlyLoading ? <EmptyRow text="Memuat..." /> : <RecapTable rows={monthly} />}
        </RecapCard>
      )}
    </>
  );
}
