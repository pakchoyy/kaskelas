import { formatCurrency } from '../lib/format';

type RecapRow = { id: string; name: string; paidDays?: number; total: number };

type RecapTableProps = {
  rows: RecapRow[];
  /** Tampilkan kolom "Hari Bayar" */
  showPaidDays?: boolean;
  totalLabel?: string;
};

/** Tabel rekap No / Nama / (Hari Bayar) / Nominal yang dipakai di banyak tampilan Rekap. */
export function RecapTable({ rows, showPaidDays = false, totalLabel = 'Total' }: RecapTableProps) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead className="border-b border-slate-100 bg-slate-50 text-left text-xs font-medium uppercase tracking-wide text-slate-500">
          <tr>
            <th className="px-4 py-3 font-medium">No</th>
            <th className="px-4 py-3 font-medium">Nama</th>
            {showPaidDays && <th className="px-4 py-3 font-medium">Hari Bayar</th>}
            <th className="px-4 py-3 text-right font-medium">{totalLabel}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map((row, index) => (
            <tr key={row.id} className="odd:bg-white even:bg-emerald-50">
              <td className="px-4 py-3 text-slate-500">{index + 1}</td>
              <td className="truncate px-4 py-3 font-medium text-slate-900">{row.name}</td>
              {showPaidDays && <td className="px-4 py-3 text-slate-600">{row.paidDays}</td>}
              <td className="truncate px-4 py-3 text-right font-semibold text-brand-700">{formatCurrency(row.total)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
