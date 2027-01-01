import { STORAGE_KEY, SAMPLE_ENTRIES, normalizeEntry } from './data.js';

export function loadEntries() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seeded = SAMPLE_ENTRIES.map(normalizeEntry);
      saveEntries(seeded);
      return seeded;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map(normalizeEntry);
  } catch {
    return SAMPLE_ENTRIES.map(normalizeEntry);
  }
}

export function saveEntries(entries) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
  } catch {
    // Abaikan jika storage penuh / mode privat
  }
}

export function exportBackupJson(entries) {
  const payload = {
    app: 'Iuran Sosial RT 11 / RW 04 — 2027',
    exportedAt: new Date().toISOString(),
    total: entries.length,
    entries,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const dateTag = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `backup-iuran-rt11-rw04-${dateTag}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function parseBackupJson(fileText) {
  const parsed = JSON.parse(fileText);
  const list = Array.isArray(parsed) ? parsed : parsed?.entries;
  if (!Array.isArray(list)) {
    throw new Error('Format file cadangan tidak valid.');
  }
  return list.map(normalizeEntry);
}
