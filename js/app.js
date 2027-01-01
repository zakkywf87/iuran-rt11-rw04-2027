import { MONTHS_SHORT, createId } from './data.js';
import {
  exportToExcel,
  buildWhatsAppText,
  parseTextImport,
  formatCategoryLabel,
  flattenEntriesForOutput,
} from './export.js';
import {
  loadEntries,
  saveEntries,
  exportBackupJson,
  parseBackupJson,
} from './storage.js';
import {
  initMotion,
  animateCounter,
  animateListEntrance,
  animateModalOpen,
  animateToast,
} from './motion.js';
import { initDragAndDrop } from './dragdrop.js';
import {
  exportToExcel,
  buildWhatsAppText,
  parseTextImport,
  formatCategoryLabel,
} from './export.js';

// State
let entries = loadEntries();
let activeFilter = 'all';
let searchQuery = '';
let selectedCategory = 'warga';
let editingId = null;
let previewMode = 'simple'; // 'simple' | 'monthly'
let confirmAction = null;
let toastTimer = null;

// DOM Refs
const el = {
  tabManage: document.getElementById('tabManage'),
  tabPreview: document.getElementById('tabPreview'),
  panelManage: document.getElementById('panelManage'),
  panelPreview: document.getElementById('panelPreview'),

  entryForm: document.getElementById('entryForm'),
  formModeBadge: document.getElementById('formModeBadge'),
  formTitle: document.getElementById('formTitle'),
  btnCancelEdit: document.getElementById('btnCancelEdit'),
  catWarga: document.getElementById('catWarga'),
  catToko: document.getElementById('catToko'),
  kkSectionTitle: document.getElementById('kkSectionTitle'),
  kkSectionHint: document.getElementById('kkSectionHint'),
  kkListContainer: document.getElementById('kkListContainer'),
  btnAddKk: document.getElementById('btnAddKk'),
  inputNote: document.getElementById('inputNote'),
  btnSubmitForm: document.getElementById('btnSubmitForm'),

  metricHouses: document.getElementById('metricHouses'),
  metricKk: document.getElementById('metricKk'),
  metricWarga: document.getElementById('metricWarga'),
  metricToko: document.getElementById('metricToko'),

  searchInput: document.getElementById('searchInput'),
  filterPills: document.querySelectorAll('.filter-pill'),
  routeList: document.getElementById('routeList'),
  emptyRouteState: document.getElementById('emptyRouteState'),

  modeSimple: document.getElementById('modeSimple'),
  modeMonthly: document.getElementById('modeMonthly'),
  previewSubtitle: document.getElementById('previewSubtitle'),
  previewTableHead: document.getElementById('previewTableHead'),
  previewTableBody: document.getElementById('previewTableBody'),
  btnPrint: document.getElementById('btnPrint'),
  btnExportExcel: document.getElementById('btnExportExcel'),
  btnCopyWa: document.getElementById('btnCopyWa'),

  btnOpenImport: document.getElementById('btnOpenImport'),
  importModal: document.getElementById('importModal'),
  importModalCard: document.getElementById('importModalCard'),
  importTextarea: document.getElementById('importTextarea'),
  btnCloseImport: document.getElementById('btnCloseImport'),
  btnCancelImport: document.getElementById('btnCancelImport'),
  btnConfirmImport: document.getElementById('btnConfirmImport'),

  btnBackupMenu: document.getElementById('btnBackupMenu'),
  backupDropdown: document.getElementById('backupDropdown'),
  btnExportJson: document.getElementById('btnExportJson'),
  inputRestoreJson: document.getElementById('inputRestoreJson'),
  btnClearAll: document.getElementById('btnClearAll'),

  confirmModal: document.getElementById('confirmModal'),
  confirmModalCard: document.getElementById('confirmModalCard'),
  confirmTitle: document.getElementById('confirmTitle'),
  confirmMessage: document.getElementById('confirmMessage'),
  btnCancelConfirm: document.getElementById('btnCancelConfirm'),
  btnOkConfirm: document.getElementById('btnOkConfirm'),

  toastEl: document.getElementById('toastEl'),
};

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function showToast(message, tone = 'teal') {
  const borderClass =
    tone === 'red'
      ? 'border-red/50 text-red'
      : tone === 'yellow'
        ? 'border-yellow/50 text-yellow'
        : 'border-teal/50 text-text';

  el.toastEl.className = `no-print fixed bottom-5 right-5 z-50 max-w-sm px-4 py-3 rounded-xl bg-mantle border shadow-2xl text-sm font-medium ${borderClass}`;
  el.toastEl.textContent = message;
  el.toastEl.classList.remove('hidden');
  animateToast(el.toastEl);

  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.toastEl.classList.add('hidden');
  }, 2800);
}

// --- FORM MULTI-KK ---
function renderKkInputs(values = ['']) {
  el.kkListContainer.innerHTML = '';
  const list = values.length ? values : [''];

  list.forEach((val, idx) => {
    const row = document.createElement('div');
    row.className = 'flex items-center gap-2';

    const labelBadge =
      selectedCategory === 'warga'
        ? `<span class="shrink-0 px-2 py-2 rounded-lg bg-crust border border-surface0 text-xs font-mono font-semibold text-teal">KK${idx + 1}</span>`
        : '';

    const removeBtn =
      selectedCategory === 'warga' && list.length > 1
        ? `<button type="button" data-remove-kk="${idx}" class="px-2.5 py-2 rounded-lg bg-red/10 text-red hover:bg-red/20 text-xs font-bold transition-colors">&times;</button>`
        : '';

    const placeholder =
      selectedCategory === 'toko'
        ? 'Contoh: Warung Sembako Barokah'
        : `Nama Kepala Keluarga ${idx + 1}`;

    row.innerHTML = `
      ${labelBadge}
      <input type="text" data-kk-input value="${escapeHtml(val)}" placeholder="${placeholder}" required class="w-full px-3.5 py-2.5 rounded-xl bg-crust border border-surface1 text-sm text-text placeholder:text-overlay1 focus:outline-none focus:border-teal transition-colors" />
      ${removeBtn}
    `;
    el.kkListContainer.appendChild(row);
  });
}

function getCurrentKkValues() {
  return Array.from(el.kkListContainer.querySelectorAll('[data-kk-input]')).map(
    (input) => input.value
  );
}

function setFormCategory(cat) {
  selectedCategory = cat === 'toko' ? 'toko' : 'warga';
  const isWarga = selectedCategory === 'warga';

  el.catWarga.className = `cat-toggle py-2 rounded-lg text-sm font-semibold transition-colors ${
    isWarga ? 'bg-teal text-crust' : 'text-subtext0 hover:text-text'
  }`;
  el.catToko.className = `cat-toggle py-2 rounded-lg text-sm font-semibold transition-colors ${
    !isWarga ? 'bg-peach text-crust' : 'text-subtext0 hover:text-text'
  }`;

  el.kkSectionTitle.textContent = isWarga ? 'Nama Kepala Keluarga' : 'Nama Toko Kontrak';
  el.kkSectionHint.classList.toggle('hidden', !isWarga);
  el.btnAddKk.classList.toggle('hidden', !isWarga);

  const current = getCurrentKkValues();
  renderKkInputs(isWarga ? current : [current[0] || '']);
}

function resetForm() {
  editingId = null;
  el.formModeBadge.textContent = 'TAMBAH BARU';
  el.formTitle.textContent = 'Tambah Titik Rute';
  el.btnSubmitForm.textContent = 'Simpan ke Daftar Rute';
  el.btnCancelEdit.classList.add('hidden');
  el.inputNote.value = '';
  setFormCategory('warga');
  renderKkInputs(['']);
}

function startEdit(id) {
  const item = entries.find((e) => e.id === id);
  if (!item) return;

  editingId = item.id;
  el.formModeBadge.textContent = 'MODE EDIT';
  el.formTitle.textContent = 'Ubah Data Titik Rute';
  el.btnSubmitForm.textContent = 'Simpan Perubahan';
  el.btnCancelEdit.classList.remove('hidden');

  setFormCategory(item.category);
  renderKkInputs([...item.names]);
  el.inputNote.value = item.note || '';
  el.entryForm.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

// --- METRICS & ROUTE LIST ---
function renderMetrics() {
  const totalHouses = entries.length;
  const wargaEntries = entries.filter((e) => e.category === 'warga');
  const tokoEntries = entries.filter((e) => e.category === 'toko');
  const totalKk = wargaEntries.reduce((sum, e) => sum + e.names.length, 0);

  animateCounter(el.metricHouses, totalHouses);
  animateCounter(el.metricKk, totalKk);
  animateCounter(el.metricWarga, wargaEntries.length);
  animateCounter(el.metricToko, tokoEntries.length);
}

function getFilteredEntries() {
  const q = searchQuery.trim().toLowerCase();
  return entries.filter((item) => {
    if (activeFilter !== 'all' && item.category !== activeFilter) return false;
    if (!q) return true;
    const inNames = item.names.some((n) => n.toLowerCase().includes(q));
    const inNote = (item.note || '').toLowerCase().includes(q);
    return inNames || inNote;
  });
}

function renderRouteList(withAnim = false) {
  const filtered = getFilteredEntries();
  el.routeList.innerHTML = '';

  if (filtered.length === 0) {
    el.emptyRouteState.classList.remove('hidden');
    return;
  }
  el.emptyRouteState.classList.add('hidden');

  const isUnfiltered = activeFilter === 'all' && !searchQuery.trim();

  filtered.forEach((item) => {
    const globalIndex = entries.findIndex((e) => e.id === item.id);
    const numStr = String(globalIndex + 1).padStart(2, '0');
    const isToko = item.category === 'toko';
    const isMultiKk = !isToko && item.names.length > 1;

    const numberBadgeClass = isToko
      ? 'bg-peach text-crust'
      : 'bg-teal text-crust';

    const catBadgeClass = isToko
      ? 'bg-peach/15 text-peach border-peach/30'
      : 'bg-teal/15 text-teal border-teal/30';

    const namesHtml = isMultiKk
      ? `
        <div class="inline-flex items-center px-2.5 py-0.5 rounded-md bg-crust border border-surface1 text-xs font-mono font-semibold text-teal mb-2">
          1 Rumah &bull; ${item.names.length} KK
        </div>
        <div class="space-y-1.5">
          ${item.names
            .map(
              (name, i) => `
            <div class="flex items-center gap-2">
              <span class="px-2 py-0.5 rounded bg-crust border border-surface1 text-[11px] font-mono font-semibold text-teal">KK${i + 1}</span>
              <span class="text-base font-semibold text-text leading-snug">${escapeHtml(name)}</span>
            </div>
          `
            )
            .join('')}
        </div>
      `
      : `<p class="text-base font-semibold text-text leading-snug">${escapeHtml(item.names[0])}</p>`;

    const noteHtml = item.note
      ? `<p class="text-xs text-subtext0 mt-1.5">${escapeHtml(item.note)}</p>`
      : '';

    const card = document.createElement('article');
    card.className =
      'route-card bg-surface0/70 hover:bg-surface0 border border-surface1 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors';
    card.dataset.id = item.id;

    card.innerHTML = `
      <div class="flex items-start gap-3 min-w-0">
        <button type="button" class="drag-handle shrink-0 w-9 h-9 rounded-xl bg-crust border border-surface1 flex items-center justify-center text-subtext0 hover:text-teal text-lg leading-none" title="Tahan & geser untuk ubah urutan">
          ⠿
        </button>

        <span class="shrink-0 px-2.5 py-1.5 rounded-lg font-mono text-sm font-bold ${numberBadgeClass}">
          ${numStr}
        </span>

        <div class="min-w-0">
          ${namesHtml}
          ${noteHtml}
        </div>
      </div>

      <div class="flex items-center justify-between sm:justify-end gap-2 shrink-0 pl-12 sm:pl-0">
        <span class="px-2.5 py-1 rounded-lg text-xs font-semibold border ${catBadgeClass}">
          ${formatCategoryLabel(item.category)}
        </span>

        <div class="flex items-center gap-1">
          <button type="button" data-move-up="${item.id}" ${!isUnfiltered || globalIndex === 0 ? 'disabled' : ''} class="w-8 h-8 rounded-lg bg-crust border border-surface1 text-text hover:border-teal disabled:opacity-35 disabled:cursor-not-allowed text-xs font-bold" title="Geser ke atas">
            ↑
          </button>
          <button type="button" data-move-down="${item.id}" ${!isUnfiltered || globalIndex === entries.length - 1 ? 'disabled' : ''} class="w-8 h-8 rounded-lg bg-crust border border-surface1 text-text hover:border-teal disabled:opacity-35 disabled:cursor-not-allowed text-xs font-bold" title="Geser ke bawah">
            ↓
          </button>
        </div>

        <button type="button" data-edit="${item.id}" class="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-text hover:bg-crust transition-colors">
          Edit
        </button>
        <button type="button" data-delete="${item.id}" class="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-subtext0 hover:text-red hover:bg-red/10 transition-colors">
          Hapus
        </button>
      </div>
    `;

    el.routeList.appendChild(card);
  });

  if (withAnim) {
    animateListEntrance('.route-card');
  }
}

// --- PREVIEW TABLE (5 ATURAN HEADER + 3 KOLOM SIMPEL) ---
function renderPreviewTable() {
  const isMonthly = previewMode === 'monthly';

  el.previewSubtitle.textContent = isMonthly
    ? 'Template Ceklis Pembukuan Bulanan (Jan–Des 2027) sesuai Urutan Rute'
    : 'Daftar Induk Nama Warga dan Toko Kontrak sesuai Urutan Rute Penagihan';

  const monthTh = isMonthly
    ? MONTHS_SHORT.map((m) => `<th class="w-10">${m}</th>`).join('')
    : '';

  el.previewTableHead.innerHTML = `
    <tr>
      <th class="w-14">No.</th>
      <th>Nama Warga / Toko</th>
      <th class="w-36">Kategori</th>
      ${monthTh}
    </tr>
  `;

  if (entries.length === 0) {
    const colSpan = isMonthly ? 15 : 3;
    el.previewTableBody.innerHTML = `
      <tr>
        <td colspan="${colSpan}" class="text-center text-subtext0 py-8">
          Belum ada data untuk ditampilkan.
        </td>
      </tr>
    `;
    return;
  }

  el.previewTableBody.innerHTML = entries
    .map((item, idx) => {
      const no = idx + 1;
      const namesHtml =
        item.names.length > 1
          ? item.names
              .map(
                (n, i) =>
                  `<div><span class="font-mono text-xs text-teal mr-1.5">KK${i + 1}</span>${escapeHtml(n)}</div>`
              )
              .join('')
          : escapeHtml(item.names[0]);

      const monthTd = isMonthly
        ? MONTHS_SHORT.map(() => `<td></td>`).join('')
        : '';

      return `
        <tr>
          <td class="text-center font-mono">${no}</td>
          <td class="font-medium">${namesHtml}</td>
          <td class="text-center">${formatCategoryLabel(item.category)}</td>
          ${monthTd}
        </tr>
      `;
    })
    .join('');
}

function syncAll(withAnim = false) {
  saveEntries(entries);
  renderMetrics();
  renderRouteList(withAnim);
  renderPreviewTable();
}

// --- MODALS ---
function openConfirm(title, message, onOk) {
  el.confirmTitle.textContent = title;
  el.confirmMessage.textContent = message;
  confirmAction = onOk;
  el.confirmModal.classList.remove('hidden');
  animateModalOpen(el.confirmModalCard);
}

function closeConfirm() {
  el.confirmModal.classList.add('hidden');
  confirmAction = null;
}

function openImportModal() {
  el.importTextarea.value = '';
  el.importModal.classList.remove('hidden');
  animateModalOpen(el.importModalCard);
  el.importTextarea.focus();
}

function closeImportModal() {
  el.importModal.classList.add('hidden');
}

// --- EVENTS ---
el.tabManage.addEventListener('click', () => {
  el.panelManage.classList.remove('hidden');
  el.panelPreview.classList.add('hidden');
  el.tabManage.className = 'tab-btn px-4 py-2 rounded-lg text-sm font-semibold transition-colors bg-teal text-crust';
  el.tabPreview.className = 'tab-btn px-4 py-2 rounded-lg text-sm font-semibold transition-colors text-subtext0 hover:text-text';
});

el.tabPreview.addEventListener('click', () => {
  el.panelManage.classList.add('hidden');
  el.panelPreview.classList.remove('hidden');
  el.tabPreview.className = 'tab-btn px-4 py-2 rounded-lg text-sm font-semibold transition-colors bg-teal text-crust';
  el.tabManage.className = 'tab-btn px-4 py-2 rounded-lg text-sm font-semibold transition-colors text-subtext0 hover:text-text';
  renderPreviewTable();
});

el.catWarga.addEventListener('click', () => setFormCategory('warga'));
el.catToko.addEventListener('click', () => setFormCategory('toko'));

el.btnAddKk.addEventListener('click', () => {
  const values = getCurrentKkValues();
  values.push('');
  renderKkInputs(values);
  const inputs = el.kkListContainer.querySelectorAll('[data-kk-input]');
  inputs[inputs.length - 1]?.focus();
});

el.kkListContainer.addEventListener('click', (e) => {
  if (!(e.target instanceof Element)) return;
  const btn = e.target.closest('[data-remove-kk]');
  if (!btn) return;
  const idx = Number(btn.dataset.removeKk);
  const values = getCurrentKkValues();
  values.splice(idx, 1);
  renderKkInputs(values);
});

el.btnCancelEdit.addEventListener('click', resetForm);

el.entryForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const names = getCurrentKkValues()
    .map((v) => v.trim())
    .filter(Boolean);

  if (names.length === 0) {
    showToast('Nama wajib diisi minimal satu.', 'yellow');
    return;
  }

  const note = el.inputNote.value.trim();

  if (editingId) {
    const idx = entries.findIndex((item) => item.id === editingId);
    if (idx !== -1) {
      entries[idx] = {
        ...entries[idx],
        category: selectedCategory,
        names: selectedCategory === 'toko' ? [names[0]] : names,
        note,
      };
    }
    showToast('Perubahan data berhasil disimpan.');
  } else {
    entries.push({
      id: createId(),
      category: selectedCategory,
      names: selectedCategory === 'toko' ? [names[0]] : names,
      note,
    });
    showToast('Titik rute baru berhasil ditambahkan.');
  }

  resetForm();
  syncAll(true);
});

el.searchInput.addEventListener('input', (e) => {
  searchQuery = e.target.value;
  renderRouteList(false);
});

el.filterPills.forEach((pill) => {
  pill.addEventListener('click', () => {
    activeFilter = pill.dataset.filter;
    el.filterPills.forEach((p) => {
      const active = p.dataset.filter === activeFilter;
      p.className = `filter-pill px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${
        active
          ? 'bg-teal text-crust'
          : 'bg-surface0 text-subtext0 hover:text-text'
      }`;
    });
    renderRouteList(true);
  });
});

el.routeList.addEventListener('click', (e) => {
  if (!(e.target instanceof Element)) return;

  const upBtn = e.target.closest('[data-move-up]');
  if (upBtn) {
    const idx = entries.findIndex((item) => item.id === upBtn.dataset.moveUp);
    if (idx > 0) {
      [entries[idx - 1], entries[idx]] = [entries[idx], entries[idx - 1]];
      syncAll(false);
    }
    return;
  }

  const downBtn = e.target.closest('[data-move-down]');
  if (downBtn) {
    const idx = entries.findIndex((item) => item.id === downBtn.dataset.moveDown);
    if (idx !== -1 && idx < entries.length - 1) {
      [entries[idx], entries[idx + 1]] = [entries[idx + 1], entries[idx]];
      syncAll(false);
    }
    return;
  }

  const editBtn = e.target.closest('[data-edit]');
  if (editBtn) {
    startEdit(editBtn.dataset.edit);
    return;
  }

  const deleteBtn = e.target.closest('[data-delete]');
  if (deleteBtn) {
    const target = entries.find((item) => item.id === deleteBtn.dataset.delete);
    if (!target) return;
    openConfirm(
      'Hapus Titik Rute?',
      `Data "${target.names.join(' / ')}" akan dihapus dari daftar pembukuan.`,
      () => {
        entries = entries.filter((item) => item.id !== target.id);
        if (editingId === target.id) resetForm();
        syncAll(false);
        showToast('Data berhasil dihapus.', 'red');
      }
    );
  }
});

// Preview Mode & Exports
el.modeSimple.addEventListener('click', () => {
  previewMode = 'simple';
  el.modeSimple.className = 'px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-teal text-crust transition-colors';
  el.modeMonthly.className = 'px-3.5 py-1.5 rounded-lg text-xs font-semibold text-subtext0 hover:text-text transition-colors';
  renderPreviewTable();
});

el.modeMonthly.addEventListener('click', () => {
  previewMode = 'monthly';
  el.modeMonthly.className = 'px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-teal text-crust transition-colors';
  el.modeSimple.className = 'px-3.5 py-1.5 rounded-lg text-xs font-semibold text-subtext0 hover:text-text transition-colors';
  renderPreviewTable();
});

el.btnPrint.addEventListener('click', () => window.print());

el.btnExportExcel.addEventListener('click', () => {
  exportToExcel(entries, previewMode);
  showToast('File Excel (.xls) berhasil diunduh.');
});

el.btnCopyWa.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(buildWhatsAppText(entries));
    showToast('Daftar teks WhatsApp berhasil disalin.');
  } catch {
    showToast('Gagal menyalin otomatis. Coba izinkan clipboard browser.', 'yellow');
  }
});

// Import Modal
el.btnOpenImport.addEventListener('click', openImportModal);
el.btnCloseImport.addEventListener('click', closeImportModal);
el.btnCancelImport.addEventListener('click', closeImportModal);

el.btnConfirmImport.addEventListener('click', () => {
  const parsed = parseTextImport(el.importTextarea.value);
  if (parsed.length === 0) {
    showToast('Masukkan minimal satu baris nama.', 'yellow');
    return;
  }
  entries = [...entries, ...parsed];
  closeImportModal();
  syncAll(true);
  showToast(`${parsed.length} titik rute berhasil diimpor.`);
});

// Backup Dropdown & Clear All
el.btnBackupMenu.addEventListener('click', (e) => {
  e.stopPropagation();
  el.backupDropdown.classList.toggle('hidden');
});

document.addEventListener('click', () => {
  el.backupDropdown.classList.add('hidden');
});

el.btnExportJson.addEventListener('click', () => {
  exportBackupJson(entries);
  showToast('Cadangan JSON berhasil diunduh.');
});

el.inputRestoreJson.addEventListener('change', async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  try {
    const text = await file.text();
    const restored = parseBackupJson(text);
    entries = restored;
    resetForm();
    syncAll(true);
    showToast(`${restored.length} data berhasil dipulihkan.`);
  } catch {
    showToast('File JSON tidak valid atau rusak.', 'red');
  } finally {
    e.target.value = '';
  }
});

el.btnClearAll.addEventListener('click', () => {
  if (entries.length === 0) return;
  openConfirm(
    'Kosongkan Semua Data?',
    'Seluruh daftar warga dan toko kontrak akan dihapus dari browser ini.',
    () => {
      entries = [];
      resetForm();
      syncAll(false);
      showToast('Semua data berhasil dikosongkan.', 'red');
    }
  );
});

el.btnCancelConfirm.addEventListener('click', closeConfirm);
el.btnOkConfirm.addEventListener('click', () => {
  const fn = confirmAction;
  closeConfirm();
  fn?.();
});

// Init Drag & Drop
initDragAndDrop({
  container: el.routeList,
  canDrag: () => activeFilter === 'all' && !searchQuery.trim(),
  onBlocked: () =>
    showToast('Matikan filter / pencarian dulu untuk menggeser urutan rute.', 'yellow'),
  onReorder: (fromIndex, toIndex) => {
    const [moved] = entries.splice(fromIndex, 1);
    entries.splice(toIndex, 0, moved);
    syncAll(false);
    showToast('Urutan rute berhasil diperbarui.');
  },
});

// Boot
resetForm();
syncAll(true);
initMotion();
