import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Save, Edit2 } from 'lucide-react';
import { BottomSheet } from '../../components/BottomSheet';
import { NominalStepper } from '../../components/NominalStepper';
import { NotesSection } from '../../components/NotesSection';
import { useAppData } from '../../hooks/useAppData';
import { useContributions } from '../../hooks/useContributions';
import { useNotes } from '../../hooks/useNotes';
import { useHandoverMarker } from '../../hooks/useHandoverMarker';
import { isKwaru } from '../../lib/appScope';
import { formatCurrency } from '../../lib/format';
import { formatDisplayDate, formatWeekday, todayIsoDate, shiftIsoDate } from '../../lib/date';
import { type SectionContext } from './shared';

export function TabunganSection({ ctx, contributionType }: { ctx: SectionContext; contributionType: 'tabungan' | 'pisangisasi' }) {
  const { students, studentsFiltered } = ctx;
  const { contributions, reload } = useAppData();

  // State untuk Tabungan
  const [tabunganMode, setTabunganMode] = useState<'setor' | 'tarik'>('setor');
  const [tabunganDate, setTabunganDate] = useState(todayIsoDate());
  const [tabunganNominals, setTabunganNominals] = useState<Record<string, string>>({});
  const [tabunganTarikNotes, setTabunganTarikNotes] = useState<Record<string, string>>({});
  const [tabunganSaving, setTabunganSaving] = useState(false);

  // State untuk Edit Saldo Tabungan per siswa
  const [editSaldoStudent, setEditSaldoStudent] = useState<{ id: string; name: string } | null>(null);
  const [editSaldoValue, setEditSaldoValue] = useState('');
  const [editSaldoSaving, setEditSaldoSaving] = useState(false);
  // Tabungan logic - per-day records
  const {
    contributions: tabunganDayRecords,
    loading: tabunganLoading,
    loadingRef: tabunganLoadingRef,
    addContribution: addTabunganContribution,
    updateContribution: updateTabunganContribution,
    removeContribution: removeTabunganContribution,
  } = useContributions(contributionType === 'pisangisasi' ? 'pisangisasi' : 'tabungan', { date: tabunganDate });

  useEffect(() => {
    if (contributionType !== 'pisangisasi') {
      return;
    }
    setTabunganMode('setor');
    setTabunganDate((prev) => `${new Date(`${prev}T00:00:00`).getFullYear()}-01-01`);
  }, [contributionType]);

  // Sync Tabungan inputs with saved contributions when navigating days
  const tabunganSyncedDateRef = useRef<string | null>(null);

  // Reset Tabungan inputs immediately when navigating days so stale values
  // are never edited while the new day is still loading
  useEffect(() => {
    setTabunganNominals({});
    setTabunganTarikNotes({});
    tabunganSyncedDateRef.current = null;
  }, [tabunganDate, tabunganMode]);

  useEffect(() => {
    if (tabunganSyncedDateRef.current === `${tabunganDate}-${tabunganMode}`) {
      return;
    }
    if (tabunganLoadingRef.current) {
      return;
    }
    const next: Record<string, string> = {};
    const nextNotes: Record<string, string> = {};
    tabunganDayRecords.forEach((c) => {
      const isTarikRecord = c.nominal < 0;
      if (tabunganMode === 'tarik' && !isTarikRecord) return;
      if (tabunganMode === 'setor' && isTarikRecord) return;
      next[c.studentId] = String(Math.abs(c.nominal));
      if (c.note) nextNotes[c.studentId] = c.note;
    });
    setTabunganNominals(next);
    setTabunganTarikNotes(nextNotes);
    tabunganSyncedDateRef.current = `${tabunganDate}-${tabunganMode}`;
  }, [tabunganDate, tabunganMode, tabunganLoading, tabunganDayRecords]);
  // Tabungan logic - calculate balance per student
  const tabunganBalances = useMemo(() => {
    return students.map(student => {
      const balance = contributions
        .filter(c => c.studentId === student.id && (c.contributionType === 'tabungan' || c.contributionType === 'pisangisasi'))
        .reduce((sum, c) => sum + c.nominal, 0);
      
      return { student, balance };
    });
  }, [students, contributions]);

  const totalTabungan = useMemo(() => {
    return tabunganBalances.reduce((sum, item) => sum + item.balance, 0);
  }, [tabunganBalances]);
  const { handoverDone, handoverSaving, toggleHandoverDone } = useHandoverMarker(
    contributionType === 'pisangisasi'
    ? `bgy-handover-pisangisasi-${new Date(`${tabunganDate}T00:00:00`).getFullYear()}`
    : ''
  );
  const tabunganNotes = useNotes('tabungan', tabunganDate, contributionType === 'tabungan');
  const handleTabunganPrevDay = () => {
    if (contributionType === 'pisangisasi') {
      setTabunganDate((prev) => {
        const year = new Date(`${prev}T00:00:00`).getFullYear() - 1;
        return `${year}-01-01`;
      });
      return;
    }
    setTabunganDate((prev) => shiftIsoDate(prev, -1) || todayIsoDate());
  };

  const handleTabunganNextDay = () => {
    if (contributionType === 'pisangisasi') {
      setTabunganDate((prev) => {
        const year = new Date(`${prev}T00:00:00`).getFullYear() + 1;
        return `${year}-01-01`;
      });
      return;
    }
    setTabunganDate((prev) => shiftIsoDate(prev, 1) || todayIsoDate());
  };

  const autosaveTabungan = async (studentId: string, nominalStr: string, noteStr: string) => {
    const nominal = parseInt(nominalStr, 10) || 0;
    const existing = tabunganDayRecords.find((c) => c.studentId === studentId);
    const noteValue = tabunganMode === 'tarik' ? (noteStr.trim() || null) : null;

    try {
      let changed = false;
      if (nominal > 0) {
        if (tabunganMode === 'tarik' && !noteValue) return; // tunggu keperluan diisi
        const signedNominal = tabunganMode === 'tarik' ? -nominal : nominal;
        if (!existing) {
          await addTabunganContribution(studentId, signedNominal, tabunganDate, undefined, undefined, noteValue);
          changed = true;
        } else if (existing.nominal !== signedNominal || (existing.note || null) !== noteValue) {
          await updateTabunganContribution(existing.id, { nominal: signedNominal, note: noteValue });
          changed = true;
        }
      } else if (existing && nominal === 0 && !noteStr) {
        await removeTabunganContribution(existing.id);
        changed = true;
      }
      if (changed) await reload();
    } catch (err) {
      console.error('Autosave tabungan gagal:', err);
    }
  };

  const tabunganTimeoutRef = useRef<Record<string, number>>({});
  const handleTabunganChange = (studentId: string, value: string) => {
    setTabunganNominals((prev) => ({ ...prev, [studentId]: value }));
    if (tabunganTimeoutRef.current[studentId]) window.clearTimeout(tabunganTimeoutRef.current[studentId]);
    tabunganTimeoutRef.current[studentId] = window.setTimeout(() => autosaveTabungan(studentId, value, tabunganTarikNotes[studentId] || ''), 600);
  };

  const handleTabunganNoteChange = (studentId: string, value: string) => {
    setTabunganTarikNotes((prev) => ({ ...prev, [studentId]: value }));
    const nominalVal = tabunganNominals[studentId] || '';
    if (tabunganTimeoutRef.current[studentId]) window.clearTimeout(tabunganTimeoutRef.current[studentId]);
    tabunganTimeoutRef.current[studentId] = window.setTimeout(() => autosaveTabungan(studentId, nominalVal, value), 600);
  };

  const handleTabunganSave = async () => {
    setTabunganSaving(true);
    try {
      for (const student of studentsFiltered) {
        const raw = tabunganNominals[student.id] || '';
        const nominal = parseInt(raw, 10) || 0;
        const existing = tabunganDayRecords.find((c) => c.studentId === student.id);
        const noteValue = tabunganMode === 'tarik' ? (tabunganTarikNotes[student.id]?.trim() || null) : null;

        if (nominal > 0) {
          if (tabunganMode === 'tarik' && !noteValue) {
            // lewati siswa ini, biar siswa lain tetap tersimpan (autosave sudah per siswa)
            continue;
          }
          const signedNominal = tabunganMode === 'setor' ? nominal : -nominal;
          if (!existing) {
            await addTabunganContribution(student.id, signedNominal, tabunganDate, undefined, undefined, noteValue);
          } else if (existing.nominal !== signedNominal || (existing.note || null) !== noteValue) {
            await updateTabunganContribution(existing.id, { nominal: signedNominal, note: noteValue });
          }
        } else if (existing) {
          await removeTabunganContribution(existing.id);
        }
      }
      await reload();
    } catch (err) {
      console.error('Failed to save tabungan:', err);
      alert(`Gagal menyimpan: ${err instanceof Error ? err.message : 'Unknown error'}`);
    } finally {
      setTabunganSaving(false);
    }
  };

  const handleEditSaldoOpen = (student: { id: string; name: string }) => {
    const balance = tabunganBalances.find((b) => b.student.id === student.id)?.balance ?? 0;
    setEditSaldoStudent(student);
    setEditSaldoValue(String(balance));
  };

  const handleEditSaldoSave = async () => {
    if (!editSaldoStudent) {
      return;
    }

    const target = Number(editSaldoValue);
    if (!Number.isFinite(target) || target < 0) {
      alert('Masukkan saldo yang valid (angka 0 atau lebih).');
      return;
    }

    const current = tabunganBalances.find((b) => b.student.id === editSaldoStudent.id)?.balance ?? 0;
    const delta = Math.round(target - current);

    setEditSaldoSaving(true);
    try {
      if (delta !== 0) {
        const today = todayIsoDate();
        const existingToday = contributions.find(
          (c) =>
            c.studentId === editSaldoStudent.id &&
            (c.contributionType === 'tabungan' || c.contributionType === 'pisangisasi') &&
            c.date === today
        );

        if (existingToday) {
          await updateTabunganContribution(existingToday.id, { nominal: existingToday.nominal + delta });
        } else {
          await addTabunganContribution(editSaldoStudent.id, delta, today);
        }
      }
      setEditSaldoStudent(null);
      setEditSaldoValue('');
      await reload();
    } catch (err) {
      console.error('Failed to edit saldo:', err);
      alert(`Gagal mengubah saldo: ${err instanceof Error ? err.message : 'Unknown error'}`);
    } finally {
      setEditSaldoSaving(false);
    }
  };

  return (
    <>
          <>
            <div className="rounded-2xl bg-white p-4 shadow-soft">
              <p className="text-xs font-medium uppercase tracking-[0.18em] text-slate-500">{contributionType === 'pisangisasi' ? 'Total Pisangisasi' : 'Total Tabungan Kelas'}</p>
              <p className="mt-1 text-2xl font-semibold text-brand-700">{formatCurrency(totalTabungan)}</p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-soft">
              <div className="mb-3 flex items-center justify-between">
                <button
                  type="button"
                  onClick={handleTabunganPrevDay}
                  className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200"
                >
                  <ChevronLeft className="h-5 w-5" strokeWidth={2} />
                </button>
                <p className="text-sm font-medium text-slate-700">
                  {contributionType === 'pisangisasi' ? new Date(`${tabunganDate}T00:00:00`).getFullYear() : `${formatWeekday(tabunganDate)}, ${formatDisplayDate(tabunganDate)}`}
                </p>
                <button
                  type="button"
                  onClick={handleTabunganNextDay}
                  className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200"
                >
                  <ChevronRight className="h-5 w-5" strokeWidth={2} />
                </button>
              </div>
              {contributionType === 'pisangisasi' ? (
                <button
                  type="button"
                  onClick={toggleHandoverDone}
                  disabled={handoverSaving}
                  className={`flex h-11 w-full items-center justify-center gap-2 rounded-xl border text-sm font-semibold transition ${
                    handoverDone ? 'border-brand-200 bg-brand-50 text-brand-700' : 'border-slate-200 bg-white text-slate-700'
                  } disabled:opacity-50`}
                >
                  <Check className="h-4 w-4" strokeWidth={3} />
                  {handoverDone ? 'Sudah diserahkan' : 'Tandai diserahkan'}
                </button>
              ) : (
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setTabunganMode('setor')}
                  className={`rounded-xl px-3 py-2 text-sm font-semibold transition ${
                    tabunganMode === 'setor'
                      ? 'bg-brand-600 text-white'
                      : 'border border-slate-200 bg-white text-slate-700'
                  }`}
                >
                  Setor
                </button>
                <button
                  type="button"
                  onClick={() => setTabunganMode('tarik')}
                  className={`rounded-xl px-3 py-2 text-sm font-semibold transition ${
                    tabunganMode === 'tarik'
                      ? 'bg-brand-600 text-white'
                      : 'border border-slate-200 bg-white text-slate-700'
                  }`}
                >
                  Tarik
                </button>
              </div>
              )}
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-soft">
              {tabunganLoading ? (
                <p className="py-6 text-center text-sm text-slate-500">Memuat data...</p>
              ) : studentsFiltered.length === 0 ? (
                <p className="py-6 text-center text-sm text-slate-500">{isKwaru ? 'Belum ada jamaah. Tambah data jamaah dulu di menu Jamaah.' : 'Belum ada siswa. Tambah data siswa dulu di menu Siswa.'}</p>
              ) : (
                <div className="space-y-2">
                  {studentsFiltered.map((student, index) => {
                    const balance = tabunganBalances.find((item) => item.student.id === student.id)?.balance ?? 0;
                    const hasNominal = !!(tabunganNominals[student.id] && parseInt(tabunganNominals[student.id], 10) > 0);
                    return (
                      <div key={student.id} className={`rounded-lg border border-slate-100 p-3 odd:bg-white even:bg-emerald-50`}>
                        <div className="flex items-center justify-between gap-3">
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium text-slate-900">{student.name}</p>
                            <div className="mt-0.5 flex items-center gap-1.5">
                              <p className="text-xs text-slate-500">{contributionType === 'pisangisasi' ? 'Total' : 'Saldo'}: {formatCurrency(balance)}</p>
                              {contributionType !== 'pisangisasi' && (
                                <button
                                  type="button"
                                  onClick={() => handleEditSaldoOpen({ id: student.id, name: student.name })}
                                  className="flex h-6 w-6 items-center justify-center rounded-md bg-slate-100 text-slate-600 hover:bg-slate-200"
                                  aria-label={`Edit saldo ${student.name}`}
                                >
                                  <Edit2 className="h-3.5 w-3.5" strokeWidth={2} />
                                </button>
                              )}
                            </div>
                          </div>
                          <NominalStepper
                            value={tabunganNominals[student.id] || ''}
                            onChange={(value) => handleTabunganChange(student.id, value)}
                            step={contributionType === 'pisangisasi' ? 10000 : 1000}
                          />
                        </div>
                        {contributionType !== 'pisangisasi' && tabunganMode === 'tarik' && hasNominal && (
                          <input
                            type="text"
                            placeholder="Buat apa? cth: beli buku"
                            value={tabunganTarikNotes[student.id] || ''}
                            onChange={(e) => handleTabunganNoteChange(student.id, e.target.value)}
                            className="mt-2 w-full rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-100"
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="flex items-center justify-center gap-6 py-1">
              <button type="button" onClick={handleTabunganPrevDay} className="flex h-10 w-10 items-center justify-center rounded-full bg-white shadow-soft border border-slate-200 text-slate-600"><ChevronLeft className="h-5 w-5" /></button>
              <button type="button" onClick={handleTabunganNextDay} className="flex h-10 w-10 items-center justify-center rounded-full bg-white shadow-soft border border-slate-200 text-slate-600"><ChevronRight className="h-5 w-5" /></button>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-soft">
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs font-medium text-slate-500">Total</p>
                <div className="flex items-center gap-3">
                  <p className="text-lg font-semibold text-slate-900">
                    {formatCurrency(
                      Object.values(tabunganNominals).reduce((sum, val) => {
                        const num = parseInt(val, 10) || 0;
                        return sum + num;
                      }, 0)
                    )}
                  </p>
                  <button
                    type="button"
                    onClick={handleTabunganSave}
                    disabled={tabunganSaving}
                    className="flex h-9 items-center gap-1.5 rounded-xl bg-brand-600 px-3 text-xs font-semibold text-white disabled:opacity-50"
                  >
                    <Save className="h-4 w-4" strokeWidth={2} />
                    {tabunganSaving ? 'Menyimpan...' : 'Simpan'}
                  </button>
                </div>
              </div>
            </div>

            {contributionType !== 'pisangisasi' && <NotesSection
              notes={tabunganNotes.notes}
              loading={tabunganNotes.loading}
              onAdd={tabunganNotes.addNote}
              onUpdate={tabunganNotes.updateNote}
              onDelete={tabunganNotes.removeNote}
            />}
          </>

      {/* Bottom Sheet - Edit Saldo Tabungan */}
      <BottomSheet
        open={editSaldoStudent !== null}
        title="Edit Saldo Tabungan"
        description={editSaldoStudent ? `Koreksi total saldo ${editSaldoStudent.name}` : undefined}
        onClose={() => {
          if (!editSaldoSaving) {
            setEditSaldoStudent(null);
            setEditSaldoValue('');
          }
        }}
      >
        <div className="space-y-4">
          <div>
            <label htmlFor="editSaldo" className="mb-2 block text-sm font-medium text-slate-700">
              Total saldo yang benar
            </label>
            <input
              id="editSaldo"
              type="number"
              min="0"
              step="1000"
              value={editSaldoValue}
              onChange={(e) => setEditSaldoValue(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-medium text-slate-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100"
            />
            <p className="mt-2 text-xs text-slate-500">
              Saldo akan disesuaikan (ditambah/dikurangi) agar total menjadi nominal di atas.
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                setEditSaldoStudent(null);
                setEditSaldoValue('');
              }}
              disabled={editSaldoSaving}
              className="flex h-12 flex-1 items-center justify-center rounded-xl border border-slate-200 text-sm font-semibold text-slate-700"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleEditSaldoSave}
              disabled={editSaldoSaving}
              className="flex h-12 flex-1 items-center justify-center rounded-xl bg-brand-600 text-sm font-semibold text-white disabled:opacity-50"
            >
              {editSaldoSaving ? 'Menyimpan...' : 'Simpan'}
            </button>
          </div>
        </div>
      </BottomSheet>
    </>
  );
}
