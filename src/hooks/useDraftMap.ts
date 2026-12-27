import { useState } from 'react';

const EMPTY: Record<string, string> = {};

/**
 * Isian yang sedang diketik pengguna, per orang, untuk satu periode.
 * Nilai yang ditampilkan = isian ini, kalau ada; kalau tidak, nilai dari data tersimpan.
 * Isian otomatis kosong lagi saat `scopeKey` (periode) berganti, tanpa efek.
 */
export function useDraftMap(scopeKey: string) {
  const [state, setState] = useState<{ key: string; values: Record<string, string> }>({ key: scopeKey, values: EMPTY });
  const drafts = state.key === scopeKey ? state.values : EMPTY;

  const setDraft = (id: string, value: string | undefined) =>
    setState((prev) => {
      const values = { ...(prev.key === scopeKey ? prev.values : EMPTY) };
      if (value === undefined) delete values[id];
      else values[id] = value;
      return { key: scopeKey, values };
    });

  return [drafts, setDraft] as const;
}

/** Nilai tampil: isian yang sedang diketik, atau nominal tersimpan. */
export function withDrafts(records: Array<{ studentId: string; nominal: number }>, drafts: Record<string, string>) {
  const values: Record<string, string> = {};
  for (const r of records) values[r.studentId] = String(r.nominal);
  return { ...values, ...drafts };
}
