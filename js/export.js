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

export function exportToExcel(entries, mode = 'simple') {
  const isMonthly = mode === 'monthly';
  const monthHeaders = isMonthly
    ? MONTHS_SHORT.map(
        (m) =>
          `<th style="background:#EBF1F6;font-weight:bold;text-align:center;border:1px solid #374151;padding:6px;">${m}</th>`
      ).join('')
    : '';

  const rowsHtml = entries
    .map((item, idx) => {
      const no = idx + 1;
      const namesCell =
        item.names.length > 1
          ? item.names.map((n, i) => `KK${i + 1}: ${escapeHtml(n)}`).join('<br/>')
          : escapeHtml(item.names[0]);
      const catLabel = formatCategoryLabel(item.category);
      const monthCells = isMonthly
        ? MONTHS_SHORT.map(
            () => `<td style="border:1px solid #374151;width:36px;"></td>`
          ).join('')
        : '';

      return `
        <tr>
          <td style="border:1px solid #374151;text-align:center;padding:5px;">${no}</td>
          <td style="border:1px solid #374151;padding:5px;">${namesCell}</td>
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
  const lines = [
    '*DAFTAR IURAN SOSIAL RT 11 / RW 04 — 2027*',
    '_(Urutan sesuai rute penagihan)_',
    '',
  ];

  entries.forEach((item, idx) => {
    const no = String(idx + 1).padStart(2, '0');
    const tag = item.category === 'toko' ? ' [Toko Kontrak]' : '';
    if (item.names.length > 1) {
      lines.push(`${no}. *1 Rumah (${item.names.length} KK)*${tag}`);
      item.names.forEach((n, i) => lines.push(`    • KK${i + 1}: ${n}`));
    } else {
      lines.push(`${no}. ${item.names[0]}${tag}`);
    }
  });

  const totalKk = entries.reduce(
    (sum, e) => sum + (e.category === 'warga' ? e.names.length : 0),
    0
  );
  const totalToko = entries.filter((e) => e.category === 'toko').length;

  lines.push('');
  lines.push(`Total Titik Rute: ${entries.length} (${totalKk} KK Warga, ${totalToko} Toko Kontrak)`);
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
