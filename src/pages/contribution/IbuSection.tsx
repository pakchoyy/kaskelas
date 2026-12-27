import { useMemo } from 'react';
import { PeriodPaymentSection } from '../../components/PeriodPaymentSection';
import { useContributions } from '../../hooks/useContributions';
import { type SectionContext } from './shared';

export function IbuSection({ ctx, kind }: { ctx: SectionContext; kind: 'kompor' | 'kas' }) {
  const { studentsFiltered, monthInfo, onPrev: handlePrevPeriod, onNext: handleNextPeriod } = ctx;

  // Ibu-ibu logic (Kompor & Kas, 5000 bulanan)
  const ibuNominal = 5000;
  const {
    toggleStudent: toggleIbuKompor,
    hasStudentPaid: hasIbuKomporPaid,
    getPaidStudentIds: getIbuKomporIds,
  } = useContributions('ibu-kompor', { periodMonth: monthInfo.month + 1, periodYear: monthInfo.year, enabled: kind === 'kompor' });
  const ibuKomporStats = useMemo(() => ({ paidCount: getIbuKomporIds().length, total: getIbuKomporIds().length * ibuNominal }), [getIbuKomporIds]);
  const {
    toggleStudent: toggleIbuKas,
    hasStudentPaid: hasIbuKasPaid,
    getPaidStudentIds: getIbuKasIds,
  } = useContributions('ibu-kas', { periodMonth: monthInfo.month + 1, periodYear: monthInfo.year, enabled: kind === 'kas' });
  const ibuKasStats = useMemo(() => ({ paidCount: getIbuKasIds().length, total: getIbuKasIds().length * ibuNominal }), [getIbuKasIds]);

  return (
    <>
      {kind === 'kompor' ? (
          <PeriodPaymentSection
            title="Kompor"
            periodLabel={monthInfo.monthName}
            nominalLabel="Iuran per ibu"
            nominal={ibuNominal}
            unit="ibu"
            emptyText="Belum ada ibu terdaftar."
            people={studentsFiltered}
            isPaid={hasIbuKomporPaid}
            onToggle={(id) => toggleIbuKompor(id, ibuNominal)}
            stats={ibuKomporStats}
            onPrev={handlePrevPeriod}
            onNext={handleNextPeriod}
          />
      ) : (
          <PeriodPaymentSection
            title="Kas Ibu-ibu"
            periodLabel={monthInfo.monthName}
            nominalLabel="Iuran per ibu"
            nominal={ibuNominal}
            unit="ibu"
            emptyText="Belum ada ibu terdaftar."
            people={studentsFiltered}
            isPaid={hasIbuKasPaid}
            onToggle={(id) => toggleIbuKas(id, ibuNominal)}
            stats={ibuKasStats}
            onPrev={handlePrevPeriod}
            onNext={handleNextPeriod}
          />
      )}
    </>
  );
}
