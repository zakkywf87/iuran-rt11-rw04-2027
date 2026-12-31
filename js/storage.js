import { STORAGE_KEY, SAMPLE_FLAG_KEY, SAMPLE_DATA } from './data.js';

export function loadFromStorage() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) {
                return {
                    items: parsed,
                    isSampleMode: localStorage.getItem(SAMPLE_FLAG_KEY) === 'true'
                };
            }
        }
    } catch (err) {
        console.error('Gagal membaca localStorage:', err);
    }

    const fallback = {
        items: JSON.parse(JSON.stringify(SAMPLE_DATA)),
        isSampleMode: true
    };
    saveToStorage(fallback.items, fallback.isSampleMode);
    return fallback;
}

export function saveToStorage(items, isSampleMode) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    localStorage.setItem(SAMPLE_FLAG_KEY, String(isSampleMode));
}

export function downloadBackupJSON(items) {
    const payload = {
        app: 'RT11_RW04_Iuran_2027',
        exportedAt: new Date().toISOString(),
        items
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Cadangan_Iuran_RT11_RW04_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

export function readBackupJSON(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const parsed = JSON.parse(e.target.result);
                const restored = Array.isArray(parsed) ? parsed : parsed.items;
                if (!Array.isArray(restored)) throw new Error('Format JSON tidak dikenali');
                resolve(restored);
            } catch (err) {
                reject(err);
            }
        };
        reader.onerror = () => reject(new Error('Gagal membaca file'));
        reader.readAsText(file);
    });
}