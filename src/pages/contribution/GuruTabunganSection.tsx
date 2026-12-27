import { useMemo, useRef } from 'react';
import { GuruPenarikanCard } from '../../components/GuruPenarikanCard';
import { PeriodPaymentSection } from '../../components/PeriodPaymentSection';
import { useAppData } from '../../hooks/useAppData';
import { useContributions } from '../../hooks/useContributions';
import { useDraftMap, withDrafts } from '../../hooks/useDraftMap';
import { sortByName } from '../../lib/nameFilters';
import { type SectionContext } from './shared';

export function GuruTabunganSection({ ctx, kind }: { ctx: SectionContext; kind: 'bulanan' | 'tw' }) {
  const { students, studentsFiltered, monthInfo, onPrev: handlePrevPeriod, onNext: handleNextPeriod } = ctx;
  const { contributions, reload } = useAppData();

  // Guru Tabungan logic
  const guruBulananNominal = 50000;
  const {
    contributions: guruBulananRecords,
    toggleStudent: toggleGuruBulanan,
    hasStudentPaid: hasGuruBulananPaid,
    getPaidStudentIds: getGuruBulananIds,
    addContribution: addGuruBulanan,
    updateContribution: updateGuruBulanan,
    removeContribution: removeGuruBulanan,
    loading: guruBulananLoading,
  } = useContributions('tabungan-guru-bulanan', {
    enabled: kind === 'bulanan',
    periodMonth: monthInfo.month + 1,
    periodYear: monthInfo.year,
  });
  const guruBulananStats = useMemo(() => {
    const total = guruBulananRecords.reduce((sum, c) => sum + c.nominal, 0);
    return { paidCount: guruBulananRecords.length, total };
  }, [guruBulananRecords]);

  const guruTwNominal = 50000;
  const twPeriod = useMemo(() => {
    const triwulan = Math.floor(monthInfo.month / 3) + 1;
    return { triwulan, year: monthInfo.year };
  }, [monthInfo]);
  const {
    contributions: guruTwRecords,
    toggleStudent: toggleGuruTw,
    hasStudentPaid: hasGuruTwPaid,
    getPaidStudentIds: getGuruTwIds,
    addContribution: addGuruTw,
    updateContribution: updateGuruTw,
    removeContribution: removeGuruTw,
    loading: guruTwLoading,
  } = useContributions('tabungan-guru-tw', {
    enabled: kind === 'tw',
    periodMonth: twPeriod.triwulan,
    periodYear: twPeriod.year,
  });
  const guruTwStats = useMemo(() => {
    const total = guruTwRecords.reduce((sum, c) => sum + c.nominal, 0);
    return { paidCount: guruTwRecords.length, total };
  }, [guruTwRecords]);

  // Penarikan tabungan guru (tipe terpisah, tanpa periode: tampil semua)
  const guruTarikBulanan = useContributions('tarik-guru-bulanan', { enabled: kind === 'bulanan' });
  const guruTarikTw = useContributions('tarik-guru-tw', { enabled: kind === 'tw' });
  const guruOptions = useMemo(() => sortByName(students).map((g) => ({ id: g.id, name: g.name })), [students]);

  const [guruBulananDrafts, setGuruBulananDraft] = useDraftMap(`${monthInfo.year}-${monthInfo.month}`);
  const [guruTwDrafts, setGuruTwDraft] = useDraftMap(`${twPeriod.year}-${twPeriod.triwulan}`);
  const guruBulananNominals = useMemo(() => withDrafts(guruBulananRecords, guruBulananDrafts), [guruBulananRecords, guruBulananDrafts]);
  const guruTwNominals = useMemo(() => withDrafts(guruTwRecords, guruTwDrafts), [guruTwRecords, guruTwDrafts]);

  const guruBulananTimeoutRef = useRef<Record<string, number>>({});
  const guruTwTimeoutRef = useRef<Record<string, number>>({});
  const handleGuruBulananChange = (studentId: string, value: string) => {
    setGuruBulananDraft(studentId, value);
    if (guruBulananTimeoutRef.current[studentId]) window.clearTimeout(guruBulananTimeoutRef.current[studentId]);
    guruBulananTimeoutRef.current[studentId] = window.setTimeout(() => autosaveGuruBulanan(studentId, value), 600);
  };
  const autosaveGuruBulanan = async (studentId: string, value: string) => {
    const nominal = parseInt(value, 10) || 0;
    const existing = guruBulananRecords.find((c) => c.studentId === studentId);
    try {
      if (nominal > 0) {
        if (!existing) await addGuruBulanan(studentId, nominal, undefined, monthInfo.month + 1, monthInfo.year);
        else if (existing.nominal !== nominal) await updateGuruBulanan(existing.id, { nominal });
      } else if (existing) {
        await removeGuruBulanan(existing.id);
      }
    } catch (err) { console.error('Guru bulanan save gagal', err); }
  };
  const handleGuruTwChange = (studentId: string, value: string) => {
    setGuruTwDraft(studentId, value);
    if (guruTwTimeoutRef.current[studentId]) window.clearTimeout(guruTwTimeoutRef.current[studentId]);
    guruTwTimeoutRef.current[studentId] = window.setTimeout(() => autosaveGuruTw(studentId, value), 600);
  };
  const autosaveGuruTw = async (studentId: string, value: string) => {
    const nominal = parseInt(value, 10) || 0;
    const existing = guruTwRecords.find((c) => c.studentId === studentId);
    try {
      if (nominal > 0) {
        if (!existing) await addGuruTw(studentId, nominal, undefined, twPeriod.triwulan, twPeriod.year);
        else if (existing.nominal !== nominal) await updateGuruTw(existing.id, { nominal });
      } else if (existing) {
        await removeGuruTw(existing.id);
      }
    } catch (err) { console.error('Guru TW save gagal', err); }
  };

  const handleGuruBulananCheckToggle = (studentId: string) => {
    const isPaid = hasGuruBulananPaid(studentId);
    if (isPaid) {
      const existing = guruBulananRecords.find((c) => c.studentId === studentId);
      setGuruBulananDraft(studentId, undefined);
      if (existing) removeGuruBulanan(existing.id);
    } else {
      const nominalStr = guruBulananNominals[studentId] || '50000';
      const nominal = parseInt(nominalStr, 10) || 50000;
      addGuruBulanan(studentId, nominal, undefined, monthInfo.month + 1, monthInfo.year);
    }
  };
  const handleGuruTwCheckToggle = (studentId: string) => {
    const isPaid = hasGuruTwPaid(studentId);
    if (isPaid) {
      const existing = guruTwRecords.find((c) => c.studentId === studentId);
      setGuruTwDraft(studentId, undefined);
      if (existing) removeGuruTw(existing.id);
    } else {
      const nominalStr = guruTwNominals[studentId] || '50000';
      const nominal = parseInt(nominalStr, 10) || 50000;
      addGuruTw(studentId, nominal, undefined, twPeriod.triwulan, twPeriod.year);
    }
  };
  const handleGuruBulananSave = async () => {
    for (const s of studentsFiltered) await autosaveGuruBulanan(s.id, guruBulananNominals[s.id] || '');
    await reload();
  };
  const handleGuruTwSave = async () => {
    for (const s of studentsFiltered) await autosaveGuruTw(s.id, guruTwNominals[s.id] || '');
    await reload();
  };

  return (
    <>
      {kind === 'bulanan' ? (
          <PeriodPaymentSection
            title="Tabungan Guru Bulanan"
            periodLabel={monthInfo.monthName}
            nominalLabel="Iuran per guru"
            nominal={guruBulananNominal}
            unit="guru"
            emptyText="Belum ada guru terdaftar."
            loading={guruBulananLoading}
            people={studentsFiltered}
            isPaid={hasGuruBulananPaid}
            onToggle={handleGuruBulananCheckToggle}
            stepper={{ value: (id) => guruBulananNominals[id] || '', onChange: handleGuruBulananChange }}
            stats={guruBulananStats}
            onPrev={handlePrevPeriod}
            onNext={handleNextPeriod}
            onSave={handleGuruBulananSave}
          >
            <GuruPenarikanCard
              title="Penarikan Tabungan Bulanan"
              gurus={guruOptions}
              records={guruTarikBulanan.contributions}
              loading={guruTarikBulanan.loading}
              error={guruTarikBulanan.error}
              onAdd={(id, nominal, date, note) => guruTarikBulanan.addContribution(id, nominal, date, undefined, undefined, note)}
              onRemove={guruTarikBulanan.removeContribution}
            />
          </PeriodPaymentSection>
      ) : (
          <PeriodPaymentSection
            title="Tabungan Guru TW"
            periodLabel={`TW ${twPeriod.triwulan} - ${twPeriod.year}`}
            periodHint={['Jan - Mar', 'Apr - Jun', 'Jul - Sep', 'Okt - Des'][twPeriod.triwulan - 1]}
            nominalLabel="Iuran per guru"
            nominal={guruTwNominal}
            unit="guru"
            emptyText="Belum ada guru terdaftar."
            loading={guruTwLoading}
            people={studentsFiltered}
            isPaid={hasGuruTwPaid}
            onToggle={handleGuruTwCheckToggle}
            stepper={{ value: (id) => guruTwNominals[id] || '', onChange: handleGuruTwChange }}
            stats={guruTwStats}
            onPrev={handlePrevPeriod}
            onNext={handleNextPeriod}
            onSave={handleGuruTwSave}
          >
            <GuruPenarikanCard
              title="Penarikan Tabungan TW"
              gurus={guruOptions}
              records={guruTarikTw.contributions}
              loading={guruTarikTw.loading}
              error={guruTarikTw.error}
              onAdd={(id, nominal, date, note) => guruTarikTw.addContribution(id, nominal, date, undefined, undefined, note)}
              onRemove={guruTarikTw.removeContribution}
            />
          </PeriodPaymentSection>
      )}
    </>
  );
}
