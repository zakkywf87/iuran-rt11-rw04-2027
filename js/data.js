export const STORAGE_KEY = 'rt11_rw04_iuran_2027_v1';

export const MONTHS_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
  'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des',
];

export const SAMPLE_ENTRIES = [
  {
    id: 'sample-1',
    category: 'warga',
    names: ['Bpk. Slamet', 'Bpk. Budi Santoso'],
    note: '1 rumah dihuni 2 KK',
  },
  {
    id: 'sample-2',
    category: 'warga',
    names: ['Bpk. Ahmad Fauzi'],
    note: '',
  },
  {
    id: 'sample-3',
    category: 'toko',
    names: ['Warung Sembako Barokah'],
    note: 'Pojok gang',
  },
];

export function createId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `id-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function normalizeEntry(raw) {
  const category = raw?.category === 'toko' ? 'toko' : 'warga';
  const names = Array.isArray(raw?.names)
    ? raw.names.map((n) => String(n).trim()).filter(Boolean)
    : [];

  return {
    id: raw?.id ? String(raw.id) : createId(),
    category,
    names: names.length > 0 ? names : ['Tanpa Nama'],
    note: raw?.note ? String(raw.note).trim() : '',
  };
}
