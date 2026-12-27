import { useSyncExternalStore } from 'react';

export type AppMode = 'siswa' | 'guru';

const STORAGE_KEY = 'app-mode';
const listeners = new Set<() => void>();

function readMode(): AppMode {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'guru' ? 'guru' : 'siswa';
  } catch {
    return 'siswa';
  }
}

let currentMode = readMode();

function subscribe(listener: () => void) {
  listeners.add(listener);
  // Tab lain mengganti mode
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) {
      currentMode = readMode();
      listener();
    }
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}

function setMode(mode: AppMode) {
  if (mode === currentMode) return;
  currentMode = mode;
  try {
    localStorage.setItem(STORAGE_KEY, mode);
  } catch {
    // tetap berlaku untuk sesi ini
  }
  listeners.forEach((listener) => listener());
}

/** Mode siswa/guru, satu nilai bersama untuk semua komponen. */
export function useAppMode() {
  const mode = useSyncExternalStore(subscribe, () => currentMode);
  return { mode, setMode, isGuru: mode === 'guru', isSiswa: mode === 'siswa' };
}
