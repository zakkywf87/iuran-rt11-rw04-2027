import { MONTHS_2027, generateId, pad2, escapeHtml } from './data.js';

export function flattenRows(items) {
    const rows = [];
    let no = 1;
    items.forEach(item => {
        const isMulti = item.category === 'warga' && item.names.length > 1;
        const headName = item.names[0];
        item.names.forEach((name, idx) => {
            const ketParts = [];
            if (isMulti && idx === 0) ketParts.push(`1 rumah (${item.names.length} KK)`);
            if (isMulti && idx > 0) ketParts.push(`1 rumah dgn ${headName}`);
            if (item.note && idx === 0) ketParts.push(item.note);

            rows.push({
                no: no++,
                displayName: idx === 0 ? name : `↳ ${name}`,
                isSubKK: idx > 0,
                categoryLabel: item.category === 'warga' ? 'Warga' : 'Toko Kontrak',
                keterangan: ketParts.join(' • ')
            });
        });
    });
    return rows;
}

export function parseImportText(rawText) {
    const lines = rawText.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    const parsed = [];

    lines.forEach(line => {
        if (/^(daftar iuran|urutan sesuai)/i.test(line)) return;
        let clean = line.replace(/^\d+[\.\)\-]\s*/, '').replace(/^[\-\•\*]\s*/, '').trim();
        if (!clean) return;

        let note = '';
        const pipeIdx = clean.indexOf('|');
        if (pipeIdx !== -1) {
            note = clean.slice(pipeIdx + 1).trim();
            clean = clean.slice(0, pipeIdx).trim();
        }

        let category = 'warga';
        if (/^\[toko\]/i.test(clean)) {
            category = 'toko';
            clean = clean.replace(/^\[toko\]\s*/i, '').trim();
        } else if (/\(toko\)|\(kontrak\)/i.test(clean)) {
            category = 'toko';
            clean = clean.replace(/\(toko\)|\(kontrak\)/ig, '').trim();
        }
        if (!clean) return;

        const names = category === 'warga'
            ? clean.split('+').map(s => s.trim()).filter(Boolean)
            : [clean];

        if (names.length) {
            parsed.push({ id: generateId(), category, names, note });
        }
    });

    return parsed;
}

export function exportRowsToExcel(rows, previewFormat) {
    const is2027 = previewFormat === '2027';
    const filename = is2027
        ? 'Template_Buku_Iuran_RT11_RW04_2027.xls'
        : 'Daftar_Induk_Iuran_RT11_RW04_2027.xls';

    const html = `
        <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
        <head><meta charset="UTF-8"><style>
            table { border-collapse: collapse; font-family: Arial, sans-serif; font-size: 10.5pt; }
            th, td { border: 1px solid #232634; padding: 6px; }
            th { background-color: #E5E7EB; font-weight: bold; }
            .title { font-size: 13pt; font-weight: bold; border: none; text-align: center; }
        </style></head><body>
        <table>
            <tr><td colspan="${is2027 ? 16 : 4}" class="title">DAFTAR WAJIB IURAN SOSIAL WARGA &amp; TOKO — RT 11 / RW 04 — TAHUN 2027</td></tr>
            <tr><td colspan="${is2027 ? 16 : 4}" style="border:none;"></td></tr>
            <tr>
                <th>No.</th><th>Nama Warga / Toko</th><th>Kategori</th>
                ${is2027 ? MONTHS_2027.map(m => `<th>${m}</th>`).join('') : ''}
                <th>Keterangan</th>
            </tr>
            ${rows.map(r => `
                <tr>
                    <td style="text-align:center;">${r.no}</td>
                    <td>${escapeHtml(r.displayName)}</td>
                    <td>${r.categoryLabel}</td>
                    ${is2027 ? MONTHS_2027.map(() => `<td></td>`).join('') : ''}
                    <td>${escapeHtml(r.keterangan)}</td>
                </tr>
            `).join('')}
        </table></body></html>
    `;

    const blob = new Blob(['\ufeff', html], { type: 'application/vnd.ms-excel;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    return filename;
}

export function buildWhatsAppText(rows) {
    const totalWarga = rows.filter(r => r.categoryLabel === 'Warga').length;
    const totalToko = rows.filter(r => r.categoryLabel === 'Toko Kontrak').length;

    let text = `*DAFTAR IURAN SOSIAL RT 11 / RW 04 (TAHUN 2027)*\n_Urutan sesuai jalur penarik_\n\n`;
    rows.forEach(r => {
        const tag = r.categoryLabel === 'Toko Kontrak' ? ' [Toko]' : '';
        const ket = r.keterangan ? ` _(${r.keterangan})_` : '';
        text += `${pad2(r.no)}. ${r.displayName}${tag}${ket}\n`;
    });
    text += `\n*Ringkasan:*\n• KK Warga: ${totalWarga}\n• Toko Kontrak: ${totalToko}\n• Total Pembayar: ${rows.length}`;
    return text;
}