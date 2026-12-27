import { RecapTable } from '../../components/RecapTable';
import { PrintReport } from '../../components/PrintReport';
import { currentMonthLabel, type RecapSectionProps } from './shared';
import { EmptyRow, RecapCard } from './RecapMonthNav';

/** Rekap sederhana per siswa (Amal Jumat, LKS). */
export function PerSiswaRecapSection({ filteredRecap, reportTitle }: RecapSectionProps) {
  return (
    <>
      <PrintReport title={reportTitle} period={currentMonthLabel()} rows={filteredRecap.perStudent} />
      <RecapCard title="Per Siswa">
        {filteredRecap.perStudent.length === 0
          ? <EmptyRow text="Belum ada data siswa" />
          : <RecapTable rows={filteredRecap.perStudent} showPaidDays />}
      </RecapCard>
    </>
  );
}
