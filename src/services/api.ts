// API Client for Kas Kelas Backend
// Base URL configured for development/production
import { appScope } from '../lib/appScope';

const API_BASE_URL = (import.meta as any).env?.VITE_API_BASE_URL || '/api';

type ApiResponse<T = any> = {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
};

const APP_KEY_STORAGE = 'app-key';

function readAppKey(): string {
  try {
    return localStorage.getItem(APP_KEY_STORAGE) || '';
  } catch {
    return '';
  }
}

let keyPrompt: Promise<string | null> | null = null;

// Semua permintaan yang ditolak berbagi satu prompt, supaya kunci hanya diminta sekali.
function askAppKey(): Promise<string | null> {
  if (!keyPrompt) {
    keyPrompt = Promise.resolve().then(() => {
      const key = window.prompt('Masukkan kunci akses aplikasi:')?.trim() || null;
      if (key) {
        try {
          localStorage.setItem(APP_KEY_STORAGE, key);
        } catch {
          // abaikan: kunci tetap dipakai untuk permintaan yang sedang berjalan
        }
      }
      keyPrompt = null;
      return key;
    });
  }
  return keyPrompt;
}

/** fetch ke API dengan kunci akses; kalau ditolak (401), minta kunci sekali lalu coba lagi. */
export async function apiFetch(url: string, options?: RequestInit, retried = false): Promise<Response> {
  const sentKey = readAppKey();
  const doFetch = () => fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'x-app-key': sentKey,
      ...options?.headers,
    },
  });
  let response: Response;
  try {
    response = await doFetch();
  } catch (err) {
    // Sinyal HP sering putus sesaat: ulangi sekali untuk permintaan baca (aman diulang)
    const method = (options?.method || 'GET').toUpperCase();
    if (method !== 'GET') throw new Error('Koneksi terputus. Periksa internet lalu coba lagi.');
    await new Promise((r) => setTimeout(r, 1200));
    try {
      response = await doFetch();
    } catch {
      throw new Error('Koneksi terputus. Periksa internet lalu coba lagi.');
    }
  }
  if (response.status === 401 && !retried && typeof window !== 'undefined') {
    // Kunci mungkin baru saja diisi oleh permintaan lain: coba dulu tanpa bertanya lagi
    const key = readAppKey() !== sentKey ? readAppKey() : await askAppKey();
    if (key) return apiFetch(url, options, true);
  }
  return response;
}

async function fetchApi<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const response = await apiFetch(`${API_BASE_URL}${endpoint}`, options);
  const result: ApiResponse<T> = await response.json();
  
  if (!result.success) {
    throw new Error(result.error || 'API request failed');
  }
  
  return result.data as T;
}

// Student types
export type Student = {
  id: string;
  name: string;
  active: boolean;
  category: 'siswa' | 'guru';
  scope?: string;
  blok?: 'etan' | 'kulon' | 'lainnya' | null;
  createdAt: string;
  updatedAt: string;
};

// Contribution types
export type ContributionType = 'kas_kelas' | 'amal_jumat' | 'paguyuban_ngaji' | 'tabungan' | 'lks' | 'tabungan_guru_bulanan' | 'tabungan_guru_tw' | 'ibu_kompor' | 'ibu_kas' | 'triwulan_jamaah' | 'pisangisasi' | 'tarik_guru_bulanan' | 'tarik_guru_tw';

export type Contribution = {
  id: string;
  studentId: string;
  contributionType: ContributionType;
  date: string;
  nominal: number;
  periodMonth: number | null;
  periodYear: number | null;
  note: string | null;
  createdAt: string;
  updatedAt: string;
};

// Finance types
export type TransactionType = 'pemasukan' | 'pengeluaran';

export type FinanceTransaction = {
  id: string;
  type: TransactionType;
  date: string;
  nominal: number;
  note: string;
  category: 'siswa' | 'guru';
  createdAt: string;
  updatedAt: string;
};

// Dashboard types
export type DashboardMetrics = {
  totalStudents: number;
  studentCounts?: { siswa: number; guru: number };
  totalKasMasuk: number;
  totalTabungan: number;
  totalPemasukanLain: number;
  totalPengeluaran: number;
  saldo: number;
  recentTransactions: Array<{
    id: string;
    date: string;
    type: string;
    note?: string;
    count?: number;
    amount: number;
  }>;
};

// Recap types
export type RecapData = {
  perStudent: Array<{
    id: string;
    number: number;
    name: string;
    paidDays: number;
    total: number;
    blok?: 'etan' | 'kulon' | 'lainnya' | null;
  }>;
  paguyubanMonths: Array<{
    id: string;
    name: string;
    months: number[];
  }>;
  totalKasMasuk: number;
  totalPemasukanLain: number;
  totalPengeluaran: number;
  totalTabunganMasuk: number;
  totalTabunganPenarikan: number;
  saldoKelas: number;
  latestCashDate: string | null;
};

export type ContributionSetting = {
  id: string;
  contributionType: ContributionType;
  defaultNominal: number | null;
  isFixed: boolean;
  createdAt: string;
  updatedAt: string;
};

export type PinjamanDetails = {
  tgl: string;
  nom: number;
  dari: string;
  perlu: string;
  lunas: boolean;
};

export type Note = {
  id: string;
  scope: string;
  periodKey: string;
  text: string;
  details?: PinjamanDetails | null;
  createdAt: string;
  updatedAt: string;
};

export type AmalJumatMarker = {
  id: string;
  fridayDate: string;
  handedOver: boolean;
  createdAt: string;
  updatedAt: string;
};

export type HandoverMarker = {
  id: string;
  scope: string;
  markerKey: string;
  handedOver: boolean;
  createdAt: string;
  updatedAt: string;
};

// Students API
export const studentsApi = {
  async getAll(includeInactive = false, category?: 'siswa' | 'guru'): Promise<Student[]> {
    const params = new URLSearchParams();
    if (includeInactive) params.set('includeInactive', 'true');
    if (category) params.set('category', category);
    params.set('scope', appScope);
    const query = params.toString() ? `?${params}` : '';
    return fetchApi<Student[]>(`/students${query}`);
  },
  
  async create(name: string, category: 'siswa' | 'guru' = 'siswa', blok?: 'etan' | 'kulon' | 'lainnya' | null): Promise<Student> {
    return fetchApi<Student>('/students', {
      method: 'POST',
      body: JSON.stringify({ name, category, scope: appScope, blok: blok ?? null }),
    });
  },
  
  async update(id: string, name: string, blok?: 'etan' | 'kulon' | 'lainnya' | null): Promise<Student> {
    return fetchApi<Student>(`/students?id=${id}`, {
      method: 'PATCH',
      body: JSON.stringify(blok === undefined ? { name } : { name, blok }),
    });
  },
  
  async delete(id: string): Promise<Student> {
    return fetchApi<Student>(`/students?id=${id}`, {
      method: 'DELETE',
    });
  },
};

// Contributions API
export const contributionsApi = {
  async getAll(filters?: {
    contributionType?: ContributionType;
    contributionTypes?: ContributionType[];
    studentId?: string;
    date?: string;
    dateFrom?: string;
    dateTo?: string;
    periodMonth?: number;
    periodYear?: number;
  }): Promise<Contribution[]> {
    const params = new URLSearchParams();
    
    if (filters?.contributionType) params.set('contribution_type', filters.contributionType);
    filters?.contributionTypes?.forEach((t) => params.append('contribution_type', t));
    if (filters?.studentId) params.set('student_id', filters.studentId);
    if (filters?.date) params.set('date', filters.date);
    if (filters?.dateFrom) params.set('date_from', filters.dateFrom);
    if (filters?.dateTo) params.set('date_to', filters.dateTo);
    if (filters?.periodMonth) params.set('period_month', filters.periodMonth.toString());
    if (filters?.periodYear) params.set('period_year', filters.periodYear.toString());
    params.set('scope', appScope);
    
    const query = params.toString() ? `?${params}` : '';
    return fetchApi<Contribution[]>(`/contributions${query}`);
  },
  
  async create(data: {
    studentId: string;
    contributionType: ContributionType;
    date: string;
    nominal: number;
    periodMonth?: number;
    periodYear?: number;
    note?: string | null;
  }): Promise<Contribution> {
    return fetchApi<Contribution>('/contributions', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },
  
  async update(id: string, data: { nominal?: number; date?: string; note?: string | null }): Promise<Contribution> {
    return fetchApi<Contribution>(`/contributions?id=${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  },
  
  async delete(id: string): Promise<Contribution> {
    return fetchApi<Contribution>(`/contributions?id=${id}`, {
      method: 'DELETE',
    });
  },
};

// Finance API
export const financeApi = {
  async getAll(filters?: {
    type?: TransactionType;
    dateFrom?: string;
    dateTo?: string;
    category?: 'siswa' | 'guru';
  }): Promise<FinanceTransaction[]> {
    const params = new URLSearchParams();
    
    if (filters?.type) params.set('type', filters.type);
    if (filters?.dateFrom) params.set('date_from', filters.dateFrom);
    if (filters?.dateTo) params.set('date_to', filters.dateTo);
    if (filters?.category) params.set('category', filters.category);
    params.set('scope', appScope);
    
    const query = params.toString() ? `?${params}` : '';
    return fetchApi<FinanceTransaction[]>(`/finance${query}`);
  },
  
  async create(data: {
    type: TransactionType;
    date: string;
    nominal: number;
    note: string;
    category?: 'siswa' | 'guru';
  }): Promise<FinanceTransaction> {
    return fetchApi<FinanceTransaction>('/finance', {
      method: 'POST',
      body: JSON.stringify({ ...data, scope: appScope }),
    });
  },
  
  async update(id: string, data: {
    type?: TransactionType;
    date?: string;
    nominal?: number;
    note?: string;
    category?: 'siswa' | 'guru';
  }): Promise<FinanceTransaction> {
    return fetchApi<FinanceTransaction>(`/finance?id=${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  },
  
  async delete(id: string): Promise<FinanceTransaction> {
    return fetchApi<FinanceTransaction>(`/finance?id=${id}`, {
      method: 'DELETE',
    });
  },
};

// Settings API
export const settingsApi = {
  async getAll(): Promise<ContributionSetting[]> {
    return fetchApi<ContributionSetting[]>('/settings');
  },
  
  async update(
    contributionType: ContributionType,
    data: { defaultNominal?: number | null }
  ): Promise<ContributionSetting> {
    return fetchApi<ContributionSetting>('/settings', {
      method: 'PATCH',
      body: JSON.stringify({ contributionType, ...data }),
    });
  },
};

// Notes API
export const notesApi = {
  async getAll(filters?: {
    scope?: string;
    periodKey?: string;
  }): Promise<Note[]> {
    const params = new URLSearchParams();
    
    if (filters?.scope) params.set('scope', filters.scope);
    if (filters?.periodKey) params.set('period_key', filters.periodKey);
    
    const query = params.toString() ? `?${params}` : '';
    return fetchApi<Note[]>(`/notes${query}`);
  },
  
  async create(data: { scope: string; periodKey: string; text: string; details?: PinjamanDetails | null }): Promise<Note> {
    return fetchApi<Note>('/notes', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },
  
  async update(id: string, data: { text: string; details?: PinjamanDetails | null }): Promise<Note> {
    return fetchApi<Note>(`/notes?id=${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  },
  
  async delete(id: string): Promise<Note> {
    return fetchApi<Note>(`/notes?id=${id}`, {
      method: 'DELETE',
    });
  },
};

// Amal Jumat Marker API
export const amalJumatApi = {
  async get(fridayDate: string): Promise<AmalJumatMarker | null> {
    return fetchApi<AmalJumatMarker | null>(`/markers?friday_date=${encodeURIComponent(fridayDate)}`);
  },
  
  async upsert(fridayDate: string, handedOver: boolean): Promise<AmalJumatMarker> {
    return fetchApi<AmalJumatMarker>('/markers', {
      method: 'PATCH',
      body: JSON.stringify({ fridayDate, handedOver }),
    });
  },
};

export const handoverApi = {
  async get(markerKey: string): Promise<HandoverMarker | null> {
    const params = new URLSearchParams();
    params.set('scope', appScope);
    params.set('marker_key', markerKey);
    return fetchApi<HandoverMarker | null>(`/handover-markers?${params.toString()}`);
  },

  async listByPrefix(prefix: string): Promise<HandoverMarker[]> {
    const params = new URLSearchParams();
    params.set('scope', appScope);
    params.set('marker_prefix', prefix);
    return fetchApi<HandoverMarker[]>(`/handover-markers?${params.toString()}`);
  },

  async upsert(markerKey: string, handedOver: boolean): Promise<HandoverMarker> {
    return fetchApi<HandoverMarker>('/handover-markers', {
      method: 'PATCH',
      body: JSON.stringify({ scope: appScope, markerKey, handedOver }),
    });
  },
};

// Dashboard API
export const dashboardApi = {
  async getMetrics(category: 'siswa' | 'guru' = 'siswa'): Promise<DashboardMetrics> {
    return fetchApi<DashboardMetrics>(`/dashboard?category=${category}&scope=${appScope}`);
  },
};

// Recap API
export const recapApi = {
  async getData(contributionType: ContributionType = 'kas_kelas'): Promise<RecapData> {
    return fetchApi<RecapData>(`/recap?contribution_type=${contributionType}&scope=${appScope}`);
  },
};
