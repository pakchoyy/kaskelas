import { PrintReport } from '../../components/PrintReport';
import { currentMonthLabel, formatLunasRange, type RecapSectionProps } from './shared';
import { EmptyRow, RecapCard } from './RecapMonthNav';

export function PaguyubanRecapSection({ recap, filteredRecap, reportTitle }: RecapSectionProps) {
  return (
    <>
      <PrintReport title={reportTitle} period={currentMonthLabel()} rows={filteredRecap.perStudent} />
      <RecapCard title="Lunas Per Siswa">
        {filteredRecap.perStudent.length === 0 ? (
          <EmptyRow text="Belum ada data siswa" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="border-b border-slate-100 bg-slate-50 text-left text-xs font-medium uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-medium">No</th>
                  <th className="px-4 py-3 font-medium">Nama</th>
                  <th className="px-4 py-3 font-medium">Bulan Lunas</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRecap.perStudent.map((student, index) => {
                  const months = recap.paguyubanMonths.find((m) => m.id === student.id)?.months ?? [];
                  return (
                    <tr key={student.id} className="odd:bg-white even:bg-emerald-50">
                      <td className="px-4 py-3 text-slate-500">{index + 1}</td>
                      <td className="truncate px-4 py-3 font-medium text-slate-900">{student.name}</td>
                      <td className="px-4 py-3 font-semibold text-brand-700">{formatLunasRange(months)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </RecapCard>
    </>
  );
}
