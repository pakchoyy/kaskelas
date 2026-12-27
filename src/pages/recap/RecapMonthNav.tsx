import { ChevronLeft, ChevronRight } from 'lucide-react';

/** Baris navigasi periode ‹ label › di atas tabel rekap. */
export function RecapMonthNav({ label, onPrev, onNext }: { label: string; onPrev: () => void; onNext: () => void }) {
  return (
    <div className="flex items-center justify-between border-b border-slate-100 px-3 py-3">
      <button type="button" onClick={onPrev} aria-label="Periode sebelumnya" className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-600"><ChevronLeft className="h-5 w-5" /></button>
      <p className="text-sm font-semibold text-slate-900">{label}</p>
      <button type="button" onClick={onNext} aria-label="Periode berikutnya" className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-600"><ChevronRight className="h-5 w-5" /></button>
    </div>
  );
}

/** Dua tombol pilihan tampilan (mis. Total / Per Bulan). */
export function ViewToggle<T extends string>({ value, options, onChange }: { value: T; options: Array<[T, string]>; onChange: (v: T) => void }) {
  return (
    <div className="grid grid-cols-2 gap-2">
      {options.map(([key, label]) => (
        <button
          key={key}
          type="button"
          onClick={() => onChange(key)}
          aria-pressed={value === key}
          className={`rounded-xl px-3 py-2.5 text-sm font-semibold transition ${value === key ? 'bg-brand-600 text-white' : 'border border-slate-200 bg-white text-slate-700'}`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

export function RecapCard({ title, header, children }: { title?: string; header?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-soft">
      {title && <div className="border-b border-slate-100 px-4 py-3"><h3 className="text-base font-semibold text-slate-900">{title}</h3></div>}
      {header}
      {children}
    </div>
  );
}

export function EmptyRow({ text }: { text: string }) {
  return <p className="py-12 text-center text-sm text-slate-500">{text}</p>;
}
