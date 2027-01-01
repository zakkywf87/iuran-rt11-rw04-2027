import { MONTHS_SHORT, createId } from './data.js';

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function formatCategoryLabel(category) {
  return category === 'toko' ? 'Toko Kontrak' : 'Warga';
}

export function flattenEntriesForOutput(entries) {
  const rows = [];
  entries.forEach((item) => {
    item.names.forEach((name) => {
      rows.push({
        no: rows.length + 1,
        name,
        category: item.category,
      });
    });
  });
  return rows;
}

export function exportToExcel(entries, mode = 'simple') {
  const isMonthly = mode === 'monthly';
  const flatRows = flattenEntriesForOutput(entries);

  const monthHeaders = isMonthly
    ? MONTHS_SHORT.map(
        (m) =>
          `<th style="background:#EBF1F6;font-weight:bold;text-align:center;border:1px solid #374151;padding:6px;">${m}</th>`
      ).join('')
    : '';

  const rowsHtml = flatRows
    .map((row) => {
      const catLabel = formatCategoryLabel(row.category);
      const monthCells = isMonthly
        ? MONTHS_SHORT.map(
            () => `<td style="border:1px solid #374151;width:36px;"></td>`
          ).join('')
        : '';

      return `
        <tr>
          <td style="border:1px solid #374151;text-align:center;padding:5px;">${row.no}</td>
          <td style="border:1px solid #374151;padding:5px;">${escapeHtml(row.name)}</td>
          <td style="border:1px solid #374151;text-align:center;padding:5px;">${catLabel}</td>
          ${monthCells}
        </tr>
      `;
    })
    .join('');

  const html = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office"
          xmlns:x="urn:schemas-microsoft-com:office:excel"
          xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <meta charset="UTF-8" />
    </head>
    <body>
      <h3 style="font-family:Arial,sans-serif;text-align:center;">
        Daftar Pembukuan Iuran Sosial RT 11 / RW 04 — Tahun 2027
      </h3>
      <table style="border-collapse:collapse;font-family:Arial,sans-serif;font-size:10pt;width:100%;">
        <thead>
          <tr>
            <th style="background:#EBF1F6;font-weight:bold;text-align:center;border:1px solid #374151;padding:6px;">No.</th>
            <th style="background:#EBF1F6;font-weight:bold;text-align:center;border:1px solid #374151;padding:6px;">Nama Warga / Toko</th>
            <th style="background:#EBF1F6;font-weight:bold;text-align:center;border:1px solid #374151;padding:6px;">Kategori</th>
            ${monthHeaders}
          </tr>
        </thead>
        <tbody>
          ${rowsHtml}
        </tbody>
      </table>
    </body>
    </html>
  `;

  const blob = new Blob([html], { type: 'application/vnd.ms-excel;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const suffix = isMonthly ? 'template-2027' : 'daftar-induk';
  a.href = url;
  a.download = `iuran-rt11-rw04-${suffix}.xls`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function buildWhatsAppText(entries) {
  const flatRows = flattenEntriesForOutput(entries);
  const lines = [
    '*DAFTAR IURAN SOSIAL RT 11 / RW 04 — 2027*',
    '_(Urutan sesuai rute penagihan)_',
    '',
  ];

  flatRows.forEach((row) => {
    const no = String(row.no).padStart(2, '0');
    const tag = row.category === 'toko' ? ' [Toko Kontrak]' : '';
    lines.push(`${no}. ${row.name}${tag}`);
  });

  const totalWarga = flatRows.filter((r) => r.category === 'warga').length;
  const totalToko = flatRows.filter((r) => r.category === 'toko').length;

  lines.push('');
  lines.push(`Total Nama Wajib Iuran: ${flatRows.length} (${totalWarga} Warga, ${totalToko} Toko Kontrak)`);
  return lines.join('\n');
}

export function parseTextImport(rawText) {
  const lines = rawText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  return lines.map((line) => {
    let category = 'warga';
    let clean = line.replace(/^\d+[.)]\s*/, '');

    if (/^\[toko\]/i.test(clean)) {
      category = 'toko';
      clean = clean.replace(/^\[toko\]\s*/i, '').trim();
    }

    const names =
      category === 'warga'
        ? clean
            .split('/')
            .map((s) => s.trim())
            .filter(Boolean)
        : [clean];

    return {
      id: createId(),
      category,
      names: names.length ? names : ['Tanpa Nama'],
      note: '',
    };
  });
}
