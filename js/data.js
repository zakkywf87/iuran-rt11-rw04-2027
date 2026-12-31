export const STORAGE_KEY = 'rt11_rw04_iuran_2027_frappe_v4';
export const SAMPLE_FLAG_KEY = 'rt11_rw04_iuran_2027_is_sample_v4';
export const MONTHS_2027 = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

export const SAMPLE_DATA = [
    { id: 'smp-1', category: 'warga', names: ['Bpk. Ahmad Fauzi'], note: '' },
    { id: 'smp-2', category: 'warga', names: ['Bpk. Slamet', 'Bpk. Budi Santoso'], note: '' },
    { id: 'smp-3', category: 'toko', names: ['Warung Sembako Barokah'], note: '' },
    { id: 'smp-4', category: 'warga', names: ['Ibu Siti Aminah'], note: 'Pojok gang' },
    { id: 'smp-5', category: 'toko', names: ['Barber Shop Jaya'], note: 'Kontrak baru' }
];

export function generateId() {
    return 'rt11-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6);
}

export function pad2(num) {
    return String(num).padStart(2, '0');
}

export function escapeHtml(str) {
    return String(str || '').replace(/[&<>"']/g, m => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[m]));
}

export function escapeAttr(str) {
    return String(str || '').replace(/"/g, '&quot;');
}