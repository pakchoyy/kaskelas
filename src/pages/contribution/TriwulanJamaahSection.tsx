import { useMemo, useRef, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Save } from 'lucide-react';
import { NominalStepper } from '../../components/NominalStepper';
import { useAppData } from '../../hooks/useAppData';
import { useContributions } from '../../hooks/useContributions';
import { useDraftMap, withDrafts } from '../../hooks/useDraftMap';
import { useHandoverMarker } from '../../hooks/useHandoverMarker';
import { formatCurrency } from '../../lib/format';
import { type SectionContext } from './shared';

export function TriwulanJamaahSection({ ctx }: { ctx: SectionContext }) {
  const { studentsFiltered, monthInfo, onPrev: handlePrevPeriod, onNext: handleNextPeriod } = ctx;
  const { contributions, reload } = useAppData();
  const contributionType = 'triwulan-jamaah' as const;

  // Triwulan Jamaah logic
  const [triwulanJamaahSaving, setTriwulanJamaahSaving] = useState(false);
  const triwulanPeriod = useMemo(() => {
    const triwulan = Math.floor(monthInfo.month / 3) + 1;
    return { triwulan, year: monthInfo.year };
  }, [monthInfo]);
  const {
    contributions: triwulanJamaahRecords,
    addContribution: addTriwulanJamaah,
    updateContribution: updateTriwulanJamaah,
    removeContribution: removeTriwulanJamaah,
    loading: triwulanJamaahLoading,
    loadingRef: triwulanJamaahLoadingRef,
  } = useContributions('triwulan-jamaah', {
    periodMonth: triwulanPeriod.triwulan,
    periodYear: triwulanPeriod.year,
  });
  const triwulanJamaahStats = useMemo(() => {
    const total = triwulanJamaahRecords.reduce((sum, c) => sum + c.nominal, 0);
    return { paidCount: triwulanJamaahRecords.length, total };
  }, [triwulanJamaahRecords]);

  const [triwulanJamaahDrafts, setTriwulanJamaahDraft] = useDraftMap(`${triwulanPeriod.year}-${triwulanPeriod.triwulan}`);
  const triwulanJamaahNominals = useMemo(() => withDrafts(triwulanJamaahRecords, triwulanJamaahDrafts), [triwulanJamaahRecords, triwulanJamaahDrafts]);

  const triwulanJamaahTimeoutRef = useRef<Record<string, number>>({});
  const handleTriwulanJamaahChange = (studentId: string, value: string) => {
    setTriwulanJamaahDraft(studentId, value);
    if (triwulanJamaahTimeoutRef.current[studentId]) window.clearTimeout(triwulanJamaahTimeoutRef.current[studentId]);
    triwulanJamaahTimeoutRef.current[studentId] = window.setTimeout(() => autosaveTriwulanJamaah(studentId, value), 600);
  };
  const autosaveTriwulanJamaah = async (studentId: string, value: string) => {
    const nominal = parseInt(value, 10) || 0;
    const existing = triwulanJamaahRecords.find((c) => c.studentId === studentId);
    try {
      if (nominal > 0) {
        if (!existing) await addTriwulanJamaah(studentId, nominal, undefined, triwulanPeriod.triwulan, triwulanPeriod.year);
        else if (existing.nominal !== nominal) await updateTriwulanJamaah(existing.id, { nominal });
      } else if (existing) {
        await removeTriwulanJamaah(existing.id);
      }
    } catch (err) { console.error('Triwulan Jamaah save gagal', err); }
  };
  const handleTriwulanJamaahSave = async () => {
    setTriwulanJamaahSaving(true);
    try {
      for (const s of studentsFiltered) {
        await autosaveTriwulanJamaah(s.id, triwulanJamaahNominals[s.id] || '');
      }
      await reload();
    } finally {
      setTriwulanJamaahSaving(false);
    }
  };

  const { handoverDone, handoverSaving, toggleHandoverDone } = useHandoverMarker(
    `bgy-handover-triwulan-${triwulanPeriod.year}-tw${triwulanPeriod.triwulan}`
  );

  return (
    <>
          <>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-soft">
              <h3 className="text-sm font-semibold text-slate-900">Triwulan Jamaah</h3>
              <div className="mt-2 flex items-center justify-between">
                <button type="button" onClick={handlePrevPeriod} className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-600"><ChevronLeft className="h-5 w-5" strokeWidth={2} /></button>
                <p className="text-sm font-medium text-slate-700">TW {triwulanPeriod.triwulan} - {triwulanPeriod.year}</p>
                <button type="button" onClick={handleNextPeriod} className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-600"><ChevronRight className="h-5 w-5" strokeWidth={2} /></button>
              </div>
              <p className="mt-1 text-center text-xs text-slate-400">{triwulanPeriod.triwulan === 1 ? 'Jan - Mar' : triwulanPeriod.triwulan === 2 ? 'Apr - Jun' : triwulanPeriod.triwulan === 3 ? 'Jul - Sep' : 'Okt - Des'}</p>
              <button
                type="button"
                onClick={toggleHandoverDone}
                disabled={handoverSaving}
                className={`mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-xl border text-sm font-semibold transition ${
                  handoverDone ? 'border-brand-200 bg-brand-50 text-brand-700' : 'border-slate-200 bg-white text-slate-700'
                } disabled:opacity-50`}
              >
                <Check className="h-4 w-4" strokeWidth={3} />
                {handoverDone ? 'Sudah diserahkan' : 'Tandai diserahkan'}
              </button>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-soft">
              {triwulanJamaahLoading ? (<p className="py-6 text-center text-sm text-slate-500">Memuat...</p>) : studentsFiltered.length === 0 ? (<p className="py-6 text-center text-sm text-slate-500">Belum ada jamaah terdaftar.</p>) : (
                <div className="space-y-2">
                  {studentsFiltered.map((student, index) => {
                    return (
                      <div key={student.id} className={`flex items-center justify-between gap-3 rounded-lg border border-slate-100 p-3 odd:bg-white even:bg-emerald-50`}>
                        <p className="min-w-0 flex-1 text-sm font-medium text-slate-900">{student.name}</p>
                        <NominalStepper value={triwulanJamaahNominals[student.id] || ''} onChange={(v) => handleTriwulanJamaahChange(student.id, v)} step={5000} />
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-soft">
              <div className="flex items-center justify-between">
                <div><p className="text-xs font-medium text-slate-500">Sudah bayar</p><p className="mt-1 text-base font-semibold text-slate-900">{triwulanJamaahStats.paidCount} jamaah</p></div>
                <div className="text-right"><p className="text-xs font-medium text-slate-500">Total</p><p className="mt-1 text-lg font-semibold text-brand-700">{formatCurrency(triwulanJamaahStats.total)}</p></div>
              </div>
            </div>
            <button type="button" onClick={handleTriwulanJamaahSave} disabled={triwulanJamaahSaving} className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-brand-600 text-sm font-semibold text-white disabled:opacity-70"><Save className="h-5 w-5" strokeWidth={2} />{triwulanJamaahSaving ? 'Menyimpan...' : 'Simpan'}</button>
            <div className="flex items-center justify-center gap-6 py-1"><button type="button" onClick={handlePrevPeriod} className="flex h-10 w-10 items-center justify-center rounded-full bg-white shadow-soft border border-slate-200 text-slate-600"><ChevronLeft className="h-5 w-5" /></button><button type="button" onClick={handleNextPeriod} className="flex h-10 w-10 items-center justify-center rounded-full bg-white shadow-soft border border-slate-200 text-slate-600"><ChevronRight className="h-5 w-5" /></button></div>
          </>
    </>
  );
}
