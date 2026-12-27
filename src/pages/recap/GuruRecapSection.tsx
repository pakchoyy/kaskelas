import { useEffect, useState } from 'react';
import { contributionsApi } from '../../services/api';
import { mapContributionTypeToApi } from '../../lib/apiHelpers';
import { isKwaru } from '../../lib/appScope';
import { RecapTable } from '../../components/RecapTable';
import { PrintReport } from '../../components/PrintReport';
import { monthShortNames, useMonthCursor, type RecapSectionProps } from './shared';
import { EmptyRow, RecapCard, RecapMonthNav, ViewToggle } from './RecapMonthNav';

export function GuruRecapSection({ recap, filteredRecap, filter, reportTitle }: RecapSectionProps) {
  const [view, setView] = useState<'total' | 'bulanan'>('total');
  const [month, shiftMonth] = useMonthCursor();
  const [monthly, setMonthly] = useState<Array<{ id: string; name: string; total: number }>>([]);
  const [monthlyLoading, setMonthlyLoading] = useState(false);

  // Per bulan: filter berdasarkan periode (bukan tanggal), supaya Agustus tidak nyangkut di September
  useEffect(() => {
    if (view !== 'bulanan') return;
    let cancelled = false;
    const apiType = mapContributionTypeToApi(filter);
    const periodMonth = apiType === 'tabungan_guru_tw' ? Math.floor((month.month - 1) / 3) + 1 : month.month;
    setMonthlyLoading(true);
    contributionsApi
      .getAll({ contributionType: apiType, periodMonth, periodYear: month.year })
      .then((data) => {
        if (cancelled) return;
        const totals = new Map<string, number>();
        data.forEach((c) => totals.set(c.studentId, (totals.get(c.studentId) || 0) + c.nominal));
        setMonthly(recap.perStudent.map((s) => ({ id: s.id, name: s.name, total: totals.get(s.id) || 0 })));
      })
      .catch((err) => console.error('Failed to load guru bulanan:', err))
      .finally(() => { if (!cancelled) setMonthlyLoading(false); });
    return () => { cancelled = true; };
  }, [view, month, recap, filter]);

  const monthLabel = `${monthShortNames[month.month - 1]} ${month.year}`;

  return (
    <>
      <PrintReport
        title={reportTitle}
        period={view === 'bulanan' ? monthLabel : 'Total keseluruhan'}
        rows={view === 'bulanan' ? monthly : filteredRecap.perStudent}
      />
      <ViewToggle value={view} onChange={setView} options={[['total', 'Total'], ['bulanan', 'Per Bulan']]} />
      {view === 'total' ? (
        <RecapCard title={isKwaru ? 'Per Ibu-ibu — Total' : 'Per Guru — Total'}>
          {filteredRecap.perStudent.length === 0
            ? <EmptyRow text={isKwaru ? 'Belum ada data ibu-ibu' : 'Belum ada data guru'} />
            : <RecapTable rows={filteredRecap.perStudent} />}
        </RecapCard>
      ) : (
        <RecapCard header={<RecapMonthNav label={monthLabel} onPrev={() => shiftMonth(-1)} onNext={() => shiftMonth(1)} />}>
          {monthlyLoading ? <EmptyRow text="Memuat..." /> : <RecapTable rows={monthly} />}
        </RecapCard>
      )}
    </>
  );
}
