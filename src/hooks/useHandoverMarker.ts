import { useEffect, useState } from 'react';
import { handoverApi } from '../services/api';

/** Penanda "sudah diserahkan" untuk satu periode (Triwulan per TW, Pisangisasi per tahun). */
export function useHandoverMarker(handoverKey: string) {
  const [handoverDone, setHandoverDone] = useState(false);
  const [handoverSaving, setHandoverSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setHandoverDone(false);
    if (!handoverKey) return;
    handoverApi
      .get(handoverKey)
      .then((marker) => {
        if (!cancelled) setHandoverDone(marker?.handedOver ?? false);
      })
      .catch((err) => console.error('Failed to load handover marker:', err));
    return () => {
      cancelled = true;
    };
  }, [handoverKey]);

  const toggleHandoverDone = async () => {
    if (!handoverKey) return;
    const next = !handoverDone;
    setHandoverDone(next);
    setHandoverSaving(true);
    try {
      await handoverApi.upsert(handoverKey, next);
    } catch (err) {
      setHandoverDone(!next);
      console.error('Failed to update handover marker:', err);
    } finally {
      setHandoverSaving(false);
    }
  };

  return { handoverDone, handoverSaving, toggleHandoverDone };
}
