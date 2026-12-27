/** Data diubah (oleh halaman mana pun): halaman yang menampilkan ringkasan memuat ulang. */
export const APP_DATA_UPDATED_EVENT = 'bgy:app-data-updated';

export function dispatchAppEvent(eventName: string): void {
  window.dispatchEvent(new Event(eventName));
}
