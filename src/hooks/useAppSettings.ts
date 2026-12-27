import { useSyncExternalStore } from 'react';
import { loadAppSettings, saveAppSettings, type AppSettings } from '../lib/appSettings';
import { settingsApi } from '../services/api';

// Satu salinan pengaturan untuk semua komponen (dulu tiap komponen punya salinan
// sendiri yang disamakan lewat event dan perbandingan JSON).
let current: AppSettings = loadAppSettings();
const listeners = new Set<() => void>();
let backendSynced = false;

function setSettings(next: AppSettings | ((prev: AppSettings) => AppSettings)) {
  const value = typeof next === 'function' ? next(current) : next;
  if (value === current) return;
  current = value;
  saveAppSettings(current);
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // Nominal kas harian di server adalah sumber kebenaran: ambil sekali per sesi
  if (!backendSynced) {
    backendSynced = true;
    settingsApi
      .getAll()
      .then((rows) => {
        const kas = rows.find((s) => s.contributionType === 'kas_kelas');
        if (kas?.defaultNominal && kas.defaultNominal > 0 && kas.defaultNominal !== current.dailyCashNominal) {
          setSettings((prev) => ({ ...prev, dailyCashNominal: kas.defaultNominal! }));
        }
      })
      .catch(() => {
        // Tetap pakai nilai tersimpan kalau server tidak terjangkau
      });
  }
  return () => {
    listeners.delete(listener);
  };
}

async function updateDailyCashNominal(nominal: number): Promise<boolean> {
  if (!Number.isFinite(nominal) || nominal <= 0) return false;
  try {
    await settingsApi.update('kas_kelas', { defaultNominal: nominal });
    setSettings((prev) => ({ ...prev, dailyCashNominal: nominal }));
    return true;
  } catch (err) {
    console.error('Failed to update daily cash nominal:', err);
    return false;
  }
}

export function useAppSettings() {
  const settings = useSyncExternalStore(subscribe, () => current);
  return { settings, setSettings, updateDailyCashNominal };
}
