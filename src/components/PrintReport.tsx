import { isKwaru } from '../lib/appScope';
import { formatCurrency } from '../lib/format';

type PrintReportProps = {
  title: string;
  period: string;
  rows: Array<{ name: string; total: number }>;
};

/** Laporan yang hanya tampil saat dicetak (tombol PDF); disembunyikan di layar lewat CSS. */
export function PrintReport({ title, period, rows }: PrintReportProps) {
  const total = rows.reduce((sum, row) => sum + row.total, 0);
  const printedAt = new Intl.DateTimeFormat('id-ID', { dateStyle: 'long', timeStyle: 'short' }).format(new Date());
  return (
    <section className={`print-report${isKwaru ? ' print-report--compact' : ''}`}>
      <div className="print-report__header">
        <h1>{title}</h1>
        <p>{period}</p>
        <p>Dicetak {printedAt}</p>
      </div>

      <table className="print-report__table">
        <thead>
          <tr>
            <th>No</th>
            <th>Nama</th>
            <th>Nominal</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={`${index}-${row.name}`}>
              <td>{index + 1}</td>
              <td>{row.name}</td>
              <td>{formatCurrency(row.total)}</td>
            </tr>
          ))}
          {rows.length === 0 && (
            <tr>
              <td colSpan={3}>Belum ada data untuk laporan ini.</td>
            </tr>
          )}
        </tbody>
        <tfoot>
          <tr>
            <td colSpan={2}>Total</td>
            <td>{formatCurrency(total)}</td>
          </tr>
        </tfoot>
      </table>

      <div className="print-report__signatures">
        <div>
          <p>Mengetahui,</p>
          <strong>{isKwaru ? 'PJTK Kelompok Waru' : 'Wali Kelas'}</strong>
        </div>
      </div>
    </section>
  );
}
