import { readStorage, writeStorage } from './storage';

export type AppSettings = {
  dailyCashNominal: number;
  className: string;
  schoolYear: string;
  backupEmail: string;
};

export const APP_SETTINGS_KEY = 'bgy-kas-kelas-settings';

export const defaultAppSettings: AppSettings = {
  dailyCashNominal: 1000,
  className: '',
  schoolYear: '',
  backupEmail: '',
};

export function loadAppSettings(): AppSettings {
  return { ...defaultAppSettings, ...readStorage<Partial<AppSettings>>(APP_SETTINGS_KEY, {}) };
}

export function saveAppSettings(settings: AppSettings): void {
  writeStorage(APP_SETTINGS_KEY, settings);
}
