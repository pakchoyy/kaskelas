import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Save } from 'lucide-react';
import { NominalStepper } from '../../components/NominalStepper';
import { useAppData } from '../../hooks/useAppData';
import { useContributions } from '../../hooks/useContributions';
import { useAmalJumatMarker } from '../../hooks/useAmalJumatMarker';
import { isKwaru } from '../../lib/appScope';
import { formatCurrency } from '../../lib/format';
import { formatDisplayDate, formatWeekday } from '../../lib/date';
import { getFriday, type SectionContext } from './shared';

export function AmalJumatSection({ ctx }: { ctx: SectionContext }) {
  const { studentsFiltered, anchorDate, onPrev: handlePrevPeriod, onNext: handleNextPeriod } = ctx;
  const { contributions } = useAppData();

  // State untuk Amal Jumat - nominal per siswa
  const [amalJumatNominals, setAmalJumatNominals] = useState<Record<string, string>>({});
  const [amalSaving, setAmalSaving] = useState(false);
  // Amal Jumat logic
  const fridayDate = useMemo(() => getFriday(anchorDate), [anchorDate]);

  const {
    contributions: amalRecords,
    loading: amalLoading,
    loadingRef: amalLoadingRef,
    addContribution: addAmalContribution,
    updateContribution: updateAmalContribution,
    removeContribution: removeAmalContribution,
  } = useContributions('amal-jumat', { date: fridayDate });

  const totalAmalJumat = useMemo(() => {
    return Object.values(amalJumatNominals).reduce((sum, val) => {
      const num = parseInt(val) || 0;
      return sum + num;
    }, 0);
  }, [amalJumatNominals]);

  // Sync Amal Jumat inputs with saved contributions when navigating weeks
  const amalSyncedDateRef = useRef<string | null>(null);

  // Reset Amal Jumat inputs immediately when navigating weeks so stale
  // values are never edited while the new week is still loading
  useEffect(() => {
    setAmalJumatNominals({});
    amalSyncedDateRef.current = null;
  }, [fridayDate]);

  useEffect(() => {
    if (amalSyncedDateRef.current === fridayDate) {
      return;
    }
    if (amalLoadingRef.current) {
      return;
    }
    const next: Record<string, string> = {};
    amalRecords.forEach((c) => {
      next[c.studentId] = String(c.nominal);
    });
    setAmalJumatNominals(next);
    amalSyncedDateRef.current = fridayDate;
  }, [fridayDate, amalLoading, amalRecords]);
  // Amal Jumat marker: penanda "diserahkan" per tanggal Jumat
  const amalMarker = useAmalJumatMarker(fridayDate);
  const handleAmalJumatChange = (studentId: string, value: string) => {
    setAmalJumatNominals((prev) => ({ ...prev, [studentId]: value }));
  };

  const handleAmalJumatSave = async () => {
    setAmalSaving(true);
    const failed: string[] = [];
    try {
      for (const student of studentsFiltered) {
        const raw = amalJumatNominals[student.id] || '';
        const nominal = parseInt(raw, 10) || 0;
        const existing = amalRecords.find((c) => c.studentId === student.id);

        if (nominal > 0) {
          if (!existing) {
            const ok = await addAmalContribution(student.id, nominal, fridayDate);
            if (!ok) failed.push(student.name);
          } else if (existing.nominal !== nominal) {
            const ok = await updateAmalContribution(existing.id, { nominal });
            if (!ok) failed.push(student.name);
          }
        } else if (existing) {
          const ok = await removeAmalContribution(existing.id);
          if (!ok) failed.push(student.name);
        }
      }

      if (failed.length > 0) {
        alert(`Gagal menyimpan untuk: ${failed.join(', ')}. Coba lagi.`);
      } else {
      }
    } catch (err) {
      console.error('Failed to save amal jumat:', err);
      alert(`Gagal menyimpan: ${err instanceof Error ? err.message : 'Unknown error'}`);
    } finally {
      setAmalSaving(false);
    }
  };

  return (
    <>
          <>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-soft">
              <h3 className="text-sm font-semibold text-slate-900">Amal Jumat</h3>
              <div className="mt-2 flex items-center justify-between">
                <button
                  type="button"
                  onClick={handlePrevPeriod}
                  className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200"
                >
                  <ChevronLeft className="h-5 w-5" strokeWidth={2} />
                </button>
                <p className="text-sm font-medium text-slate-700">
                  {formatWeekday(fridayDate)}, {formatDisplayDate(fridayDate)}
                </p>
                <button
                  type="button"
                  onClick={handleNextPeriod}
                  className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200"
                >
                  <ChevronRight className="h-5 w-5" strokeWidth={2} />
                </button>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-soft">
              {amalLoading ? (
                <p className="py-6 text-center text-sm text-slate-500">Memuat data...</p>
              ) : studentsFiltered.length === 0 ? (
                <p className="py-6 text-center text-sm text-slate-500">{isKwaru ? 'Belum ada jamaah terdaftar.' : 'Belum ada siswa terdaftar.'}</p>
              ) : (
                <div className="space-y-2">
                  {studentsFiltered.map((student, index) => (
                    <div key={student.id} className={`flex items-center justify-between gap-3 rounded-lg border border-slate-100 p-3 odd:bg-white even:bg-emerald-50`}>
                      <p className="text-sm font-medium text-slate-900">{student.name}</p>
                      <NominalStepper
                        value={amalJumatNominals[student.id] || ''}
                        onChange={(value) => handleAmalJumatChange(student.id, value)}
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center justify-center gap-6 py-1">
              <button type="button" onClick={handlePrevPeriod} className="flex h-10 w-10 items-center justify-center rounded-full bg-white shadow-soft border border-slate-200 text-slate-600"><ChevronLeft className="h-5 w-5" /></button>
              <button type="button" onClick={handleNextPeriod} className="flex h-10 w-10 items-center justify-center rounded-full bg-white shadow-soft border border-slate-200 text-slate-600"><ChevronRight className="h-5 w-5" /></button>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-soft">
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs font-medium text-slate-500">Total Amal Jumat</p>
                <div className="flex items-center gap-3">
                  <p className="text-lg font-semibold text-slate-900">
                    {formatCurrency(totalAmalJumat)}
                  </p>
                  <button
                    type="button"
                    onClick={handleAmalJumatSave}
                    disabled={amalSaving}
                    className="flex h-9 items-center gap-1.5 rounded-xl bg-brand-600 px-3 text-xs font-semibold text-white disabled:opacity-50"
                  >
                    <Save className="h-4 w-4" strokeWidth={2} />
                    {amalSaving ? 'Menyimpan...' : 'Simpan'}
                  </button>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-soft">
              <button
                type="button"
                onClick={() => amalMarker.toggle()}
                disabled={amalMarker.loading || amalMarker.saving}
                className="flex w-full items-center justify-between gap-3"
              >
                <span className="text-left">
                  <span className="block text-sm font-semibold text-slate-900">Diserahkan</span>
                  <span className="mt-0.5 block text-xs text-slate-500">
                    Penanda uang amal Jumat sudah diserahkan
                  </span>
                </span>
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition ${
                    amalMarker.handedOver
                      ? 'bg-brand-600 text-white'
                      : 'border-2 border-slate-300 text-transparent'
                  }`}
                >
                  <Check className="h-5 w-5" strokeWidth={3} />
                </span>
              </button>
            </div>
          </>
    </>
  );
}
