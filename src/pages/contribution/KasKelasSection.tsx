import { useMemo, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Save, Edit2 } from 'lucide-react';
import { BottomSheet } from '../../components/BottomSheet';
import { NotesSection } from '../../components/NotesSection';
import { useAppData } from '../../hooks/useAppData';
import { useAppSettings } from '../../hooks/useAppSettings';
import { useNotes } from '../../hooks/useNotes';
import { isKwaru } from '../../lib/appScope';
import { formatCurrency } from '../../lib/format';
import { weekDays, getWeekDates, formatWeekRange, type WeekDayKey, type SectionContext } from './shared';

export function KasKelasSection({ ctx }: { ctx: SectionContext }) {
  const { students, studentsFiltered, anchorDate, onPrev: handlePrevPeriod, onNext: handleNextPeriod } = ctx;
  const { cashRecords, setCheckedStudents } = useAppData();
  const { settings, updateDailyCashNominal } = useAppSettings();

  // State untuk edit nominal Kas Kelas
  const [editNominalOpen, setEditNominalOpen] = useState(false);
  const [editNominalValue, setEditNominalValue] = useState('');
  // Kas Kelas logic
  const weekDates = useMemo(() => getWeekDates(anchorDate), [anchorDate]);

  const weekSummary = useMemo(() => {
    const dailyNominal = settings.dailyCashNominal || 2000;
    return weekDays.map((wd) => {
      const dateIso = weekDates[wd.key];
      const record = cashRecords[dateIso];
      const checkedIds = record?.checkedStudentIds ?? [];
      return {
        dayKey: wd.key,
        dayLabel: wd.label,
        date: dateIso,
        count: checkedIds.length,
        total: checkedIds.length * dailyNominal,
      };
    });
  }, [cashRecords, settings.dailyCashNominal, weekDates]);

  const kasKelasCheckState = useMemo(() => {
    const state: Record<string, Record<WeekDayKey, boolean>> = {};
    studentsFiltered.forEach((student) => {
      const studentState: Record<WeekDayKey, boolean> = {} as Record<WeekDayKey, boolean>;
      weekDays.forEach((wd) => {
        const dateIso = weekDates[wd.key];
        const record = cashRecords[dateIso];
        studentState[wd.key] = record?.checkedStudentIds.includes(student.id) ?? false;
      });
      state[student.id] = studentState;
    });
    return state;
  }, [cashRecords, students, weekDates]);
  // Notes: Kas Kelas per minggu (kunci = hari Senin), Tabungan per hari
  const kasKelasNotes = useNotes('kas_kelas', weekDates.senin);
  const handleKasKelasToggle = (studentId: string, dayKey: WeekDayKey) => {
    const dateIso = weekDates[dayKey];
    const record = cashRecords[dateIso];
    const currentChecked = record?.checkedStudentIds ?? [];
    const isChecked = currentChecked.includes(studentId);
    const newChecked = isChecked
      ? currentChecked.filter((id) => id !== studentId)
      : [...currentChecked, studentId];
    setCheckedStudents(dateIso, newChecked);
  };

  const handleKasKelasSave = () => {
  };

  const handleEditNominalOpen = () => {
    setEditNominalValue(String(settings.dailyCashNominal || 2000));
    setEditNominalOpen(true);
  };

  const handleEditNominalSave = async () => {
    const nominal = Number(editNominalValue);
    if (Number.isFinite(nominal) && nominal > 0) {
      await updateDailyCashNominal(nominal);
    }
    setEditNominalOpen(false);
  };

  return (
    <>
          <>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-soft">
              <h3 className="text-sm font-semibold text-slate-900">Kas Kelas</h3>
              <div className="mt-3 flex items-center justify-between">
                <p className="text-xs text-slate-500">Nominal harian</p>
                <div className="flex items-center gap-2">
                  <p className="text-base font-semibold text-slate-900">
                    {formatCurrency(settings.dailyCashNominal || 2000)}
                  </p>
                  <button
                    type="button"
                    onClick={handleEditNominalOpen}
                    className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200"
                  >
                    <Edit2 className="h-4 w-4" strokeWidth={2} />
                  </button>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-soft">
              <div className="mb-3 flex items-center justify-between">
                <button
                  type="button"
                  onClick={handlePrevPeriod}
                  className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200"
                >
                  <ChevronLeft className="h-5 w-5" strokeWidth={2} />
                </button>
                <p className="text-sm font-semibold text-slate-900">
                  {formatWeekRange(weekDates)}
                </p>
                <button
                  type="button"
                  onClick={handleNextPeriod}
                  className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200"
                >
                  <ChevronRight className="h-5 w-5" strokeWidth={2} />
                </button>
              </div>

              {studentsFiltered.length === 0 ? (
                <p className="py-6 text-center text-sm text-slate-500">{isKwaru ? 'Belum ada jamaah terdaftar.' : 'Belum ada siswa terdaftar.'}</p>
              ) : (
                <table className="w-full table-fixed text-sm">
                  <thead>
                    <tr className="border-b border-slate-100">
                      <th className="w-[35%] px-2 py-2 text-left text-xs font-medium text-slate-500">{isKwaru ? 'Jamaah' : 'Siswa'}</th>
                      {weekDays.map((wd) => (
                        <th key={wd.key} className="w-[16.25%] px-1 py-2 text-center text-xs font-medium text-slate-500">
                          {wd.label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {studentsFiltered.map((student) => (
                      <tr key={student.id} className="border-b border-slate-50 last:border-0">
                        <td className="px-2 py-2 text-xs font-medium text-slate-900">{student.name}</td>
                        {weekDays.map((wd) => {
                          const isChecked = kasKelasCheckState[student.id]?.[wd.key] ?? false;
                          return (
                            <td key={wd.key} className="px-1 py-2 text-center">
                              <button
                                type="button"
                                onClick={() => handleKasKelasToggle(student.id, wd.key)}
                                className={`mx-auto flex h-7 w-7 items-center justify-center rounded-lg transition ${
                                  isChecked
                                    ? 'bg-brand-600 text-white'
                                    : 'border border-slate-200 bg-white text-slate-400 hover:border-slate-300'
                                }`}
                              >
                                {isChecked && <Check className="h-4 w-4" strokeWidth={2.5} />}
                              </button>
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            <div className="flex items-center justify-center gap-6 py-1">
              <button type="button" onClick={handlePrevPeriod} className="flex h-10 w-10 items-center justify-center rounded-full bg-white shadow-soft border border-slate-200 text-slate-600"><ChevronLeft className="h-5 w-5" /></button>
              <button type="button" onClick={handleNextPeriod} className="flex h-10 w-10 items-center justify-center rounded-full bg-white shadow-soft border border-slate-200 text-slate-600"><ChevronRight className="h-5 w-5" /></button>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-soft">
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs font-medium text-slate-500">Total minggu</p>
                <div className="flex items-center gap-3">
                  <p className="text-lg font-semibold text-slate-900">
                    {formatCurrency(weekSummary.reduce((sum, item) => sum + item.total, 0))}
                  </p>
                  <button
                    type="button"
                    onClick={handleKasKelasSave}
                    className="flex h-9 items-center gap-1.5 rounded-xl bg-brand-600 px-3 text-xs font-semibold text-white"
                  >
                    <Save className="h-4 w-4" strokeWidth={2} />
                    Simpan
                  </button>
                </div>
              </div>
            </div>

            <NotesSection
              notes={kasKelasNotes.notes}
              loading={kasKelasNotes.loading}
              onAdd={kasKelasNotes.addNote}
              onUpdate={kasKelasNotes.updateNote}
              onDelete={kasKelasNotes.removeNote}
            />
          </>

      {/* Bottom Sheet - Edit Nominal Kas Kelas */}
      <BottomSheet
        open={editNominalOpen}
        title="Edit Nominal"
        description="Ubah nominal iuran harian Kas Kelas"
        onClose={() => setEditNominalOpen(false)}
      >        <div className="space-y-4">
          <div>
            <label htmlFor="nominal" className="mb-2 block text-sm font-medium text-slate-700">
              Nominal iuran
            </label>
            <input
              id="nominal"
              type="number"
              value={editNominalValue}
              onChange={(e) => setEditNominalValue(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-medium text-slate-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100"
            />
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setEditNominalOpen(false)}
              className="flex h-12 flex-1 items-center justify-center rounded-xl border border-slate-200 text-sm font-semibold text-slate-700"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleEditNominalSave}
              className="flex h-12 flex-1 items-center justify-center rounded-xl bg-brand-600 text-sm font-semibold text-white"
            >
              Simpan
            </button>
          </div>
        </div>
      </BottomSheet>
    </>
  );
}
