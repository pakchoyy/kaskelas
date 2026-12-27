import { useMemo } from 'react';
import { Check, ChevronLeft, ChevronRight, Save } from 'lucide-react';
import { useContributions } from '../../hooks/useContributions';
import { isKwaru } from '../../lib/appScope';
import { formatCurrency } from '../../lib/format';
import { type SectionContext } from './shared';

export function PaguyubanSection({ ctx }: { ctx: SectionContext }) {
  const { studentsFiltered, monthInfo, onPrev: handlePrevPeriod, onNext: handleNextPeriod } = ctx;

  const paguyubanNominal = 12000;

  const {
    toggleStudent: togglePaguyubanStudent,
    hasStudentPaid: hasPaguyubanPaid,
    getPaidStudentIds: getPaguyubanPaidIds,
  } = useContributions('paguyuban-ngaji', {
    periodMonth: monthInfo.month + 1,
    periodYear: monthInfo.year,
  });

  const paguyubanStats = useMemo(() => {
    const paidCount = getPaguyubanPaidIds().length;
    return {
      paidCount,
      total: paidCount * paguyubanNominal,
    };
  }, [getPaguyubanPaidIds, paguyubanNominal]);
  const handlePaguyubanToggle = (studentId: string) => {
    togglePaguyubanStudent(studentId, paguyubanNominal);
  };

  const handlePaguyubanSave = () => {
    alert('Data Paguyuban Ngaji tersimpan otomatis.');
  };

  return (
    <>
          <>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-soft">
              <h3 className="text-sm font-semibold text-slate-900">Paguyuban Ngaji</h3>
              <div className="mt-2 flex items-center justify-between">
                <button
                  type="button"
                  onClick={handlePrevPeriod}
                  className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200"
                >
                  <ChevronLeft className="h-5 w-5" strokeWidth={2} />
                </button>
                <p className="text-sm font-medium text-slate-700">{monthInfo.monthName}</p>
                <button
                  type="button"
                  onClick={handleNextPeriod}
                  className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200"
                >
                  <ChevronRight className="h-5 w-5" strokeWidth={2} />
                </button>
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3">
                <p className="text-xs text-slate-500">Iuran per {isKwaru ? 'jamaah' : 'siswa'}</p>
                <p className="text-base font-semibold text-slate-900">{formatCurrency(paguyubanNominal)}</p>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-soft">
              {studentsFiltered.length === 0 ? (
                <p className="py-6 text-center text-sm text-slate-500">{isKwaru ? 'Belum ada jamaah terdaftar.' : 'Belum ada siswa terdaftar.'}</p>
              ) : (
                <div className="space-y-2">
                  {studentsFiltered.map((student, index) => {
                    const isPaid = hasPaguyubanPaid(student.id);
                    return (
                      <button
                        key={student.id}
                        type="button"
                        onClick={() => handlePaguyubanToggle(student.id)}
                        className={`flex w-full items-center justify-between gap-3 rounded-lg border border-slate-100 p-3 text-left hover:bg-slate-50 odd:bg-white even:bg-emerald-50`}
                      >
                        <p className="text-sm font-medium text-slate-900">{student.name}</p>
                        <div
                          className={`flex h-7 w-7 items-center justify-center rounded-full ${
                            isPaid ? 'bg-brand-600 text-white' : 'border-2 border-slate-300 text-slate-300'
                          }`}
                        >
                          {isPaid && <Check className="h-4 w-4" strokeWidth={3} />}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="flex items-center justify-center gap-6 py-1">
              <button type="button" onClick={handlePrevPeriod} className="flex h-10 w-10 items-center justify-center rounded-full bg-white shadow-soft border border-slate-200 text-slate-600"><ChevronLeft className="h-5 w-5" /></button>
              <button type="button" onClick={handleNextPeriod} className="flex h-10 w-10 items-center justify-center rounded-full bg-white shadow-soft border border-slate-200 text-slate-600"><ChevronRight className="h-5 w-5" /></button>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-soft">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-slate-500">Sudah bayar</p>
                  <p className="mt-1 text-base font-semibold text-slate-900">{isKwaru ? `${paguyubanStats.paidCount} jamaah` : `${paguyubanStats.paidCount} siswa`}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs font-medium text-slate-500">Total</p>
                  <p className="mt-1 text-lg font-semibold text-brand-700">{formatCurrency(paguyubanStats.total)}</p>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handlePaguyubanSave}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-brand-600 text-sm font-semibold text-white"
            >
              <Save className="h-5 w-5" strokeWidth={2} />
              Simpan
            </button>
          </>
    </>
  );
}
