import { SAMPLE_DATA, MONTHS_2027, generateId, pad2, escapeHtml, escapeAttr } from './data.js';
import { loadFromStorage, saveToStorage, downloadBackupJSON, readBackupJSON } from './storage.js';
import { createDragController } from './dragdrop.js';
import { flattenRows, parseImportText, exportRowsToExcel, buildWhatsAppText } from './export.js';
import {
    runAnim,
    animateMetricNumber,
    initGlobalMicroInteractions,
    playEntranceAnimations,
    animateStaggerElements
} from './motion.js';

let items = [];
let isSampleMode = false;
let bannerDismissed = false;
let formCategory = 'warga';
let editingId = null;
let activeTab = 'manage';
let activeFilter = 'all';
let previewFormat = 'simple';
let confirmAction = null;
let metricCache = { points: 0, warga: 0, toko: 0, total: 0 };

const dragController = createDragController({
    getListEl: () => document.getElementById('route-list'),
    isBlocked: () => isFilterActive(),
    onBlocked: () => showToast('Urutan rute hanya bisa digeser saat filter "Semua" aktif dan pencarian kosong.', 'info'),
    onCancel: () => showToast('Penggeseran urutan dibatalkan.', 'info'),
    onReorder: (fromIdx, toIdx) => {
        const [moved] = items.splice(fromIdx, 1);
        items.splice(toIdx, 0, moved);
        persist();
        renderAll({ animateCards: false, highlightId: moved.id });
        showToast('Urutan rute diperbarui.');
    }
});

document.addEventListener('DOMContentLoaded', () => {
    const loaded = loadFromStorage();
    items = loaded.items;
    isSampleMode = loaded.isSampleMode;

    resetForm();
    renderAll({ animateCards: true });
    initGlobalMicroInteractions(() => dragController.isDragging());
    playEntranceAnimations();

    document.addEventListener('click', (e) => {
        const wrapper = document.getElementById('backup-dropdown-wrapper');
        if (wrapper && !wrapper.contains(e.target)) closeBackupMenu();
    });

    document.getElementById('confirm-ok-btn').addEventListener('click', () => {
        if (typeof confirmAction === 'function') confirmAction();
        closeConfirmModal();
    });
});

function persist() {
    try {
        saveToStorage(items, isSampleMode);
    } catch {
        showToast('Gagal menyimpan ke memori browser.', 'error');
    }
}

function switchTab(tab) {
    if (activeTab === tab) return;
    activeTab = tab;
    const btnManage = document.getElementById('tab-manage');
    const btnPreview = document.getElementById('tab-preview');
    const viewManage = document.getElementById('view-manage');
    const viewPreview = document.getElementById('view-preview');

    const activeCls = 'px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition bg-teal text-crust shadow-sm';
    const idleCls = 'px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition text-ink-sub hover:text-ink';

    btnManage.className = tab === 'manage' ? activeCls : idleCls;
    btnPreview.className = tab === 'preview' ? activeCls : idleCls;
    viewManage.classList.toggle('hidden', tab !== 'manage');
    viewPreview.classList.toggle('hidden', tab !== 'preview');

    const targetView = tab === 'manage' ? viewManage : viewPreview;
    if (tab === 'preview') renderPreviewTable();
    runAnim(targetView, { opacity: [0, 1], y: [12, 0], duration: 340, ease: 'outExpo' });
}

function toggleBackupMenu() {
    const menu = document.getElementById('backup-menu');
    if (menu.classList.contains('hidden')) {
        menu.classList.remove('hidden');
        runAnim(menu, { opacity: [0, 1], y: [-8, 0], scale: [0.95, 1], duration: 220, ease: 'outExpo' });
    } else {
        closeBackupMenu();
    }
}

function closeBackupMenu() {
    const menu = document.getElementById('backup-menu');
    if (menu.classList.contains('hidden')) return;
    runAnim(menu, {
        opacity: [1, 0], y: [0, -6], scale: [1, 0.96], duration: 150, ease: 'inQuad',
        onComplete: () => {
            menu.classList.add('hidden');
            menu.style.opacity = '';
            menu.style.transform = '';
        }
    });
}

function dismissSampleBanner() {
    bannerDismissed = true;
    const banner = document.getElementById('sample-banner');
    runAnim(banner, {
        opacity: [1, 0], y: [0, -8], duration: 200, ease: 'inQuad',
        onComplete: () => {
            banner.classList.add('hidden');
            banner.style.opacity = '';
            banner.style.transform = '';
        }
    });
}

function setFormCategory(cat, presetNames = null) {
    formCategory = cat;
    const btnWarga = document.getElementById('cat-warga');
    const btnToko = document.getElementById('cat-toko');
    const label = document.getElementById('name-input-label');
    const caption = document.getElementById('multi-kk-caption');
    const btnAddKK = document.getElementById('btn-add-kk');

    if (cat === 'warga') {
        btnWarga.className = 'py-2.5 px-3 rounded-lg text-xs sm:text-sm font-bold transition bg-teal text-crust';
        btnToko.className = 'py-2.5 px-3 rounded-lg text-xs sm:text-sm font-semibold transition text-ink-sub hover:text-ink';
        label.textContent = 'Nama Kepala Keluarga';
        caption.classList.remove('hidden');
        btnAddKK.classList.remove('hidden');
        runAnim(btnWarga, { scale: [0.95, 1], duration: 240, ease: 'outBack(1.6)' });
    } else {
        btnToko.className = 'py-2.5 px-3 rounded-lg text-xs sm:text-sm font-bold transition bg-peach text-crust';
        btnWarga.className = 'py-2.5 px-3 rounded-lg text-xs sm:text-sm font-semibold transition text-ink-sub hover:text-ink';
        label.textContent = 'Nama Toko / Pengontrak';
        caption.classList.add('hidden');
        btnAddKK.classList.add('hidden');
        runAnim(btnToko, { scale: [0.95, 1], duration: 240, ease: 'outBack(1.6)' });
    }

    if (presetNames) {
        renderNameInputs(presetNames);
    } else {
        const current = getFormNames();
        renderNameInputs(cat === 'toko' ? [current[0] || ''] : (current.length ? current : ['']));
    }
}

function renderNameInputs(values) {
    const container = document.getElementById('names-input-container');
    container.innerHTML = '';
    (values.length ? values : ['']).forEach((val, idx) => appendNameInputRow(container, val, idx));
    runAnim(container.children, { opacity: [0, 1], y: [-6, 0], duration: 240, ease: 'outExpo' });
}

function addKKRow() {
    const container = document.getElementById('names-input-container');
    const newRow = appendNameInputRow(container, '', container.children.length);
    const inputs = container.querySelectorAll('input');
    if (inputs.length) inputs[inputs.length - 1].focus();
    if (newRow) {
        runAnim(newRow, { opacity: [0, 1], y: [-10, 0], scale: [0.97, 1], duration: 280, ease: 'outBack(1.4)' });
    }
}

function appendNameInputRow(container, value, idx) {
    const row = document.createElement('div');
    row.className = 'flex items-center gap-2';
    const isToko = formCategory === 'toko';
    const placeholder = isToko ? 'Contoh: Warung Sembako Barokah' : (idx === 0 ? 'Contoh: Bpk. Ahmad Fauzi' : `Nama KK ke-${idx + 1} serumah`);

    row.innerHTML = `
        ${!isToko ? `<span class="font-mono text-[11px] font-semibold text-teal bg-surface0 border border-surface1 rounded-md px-1.5 py-1 w-9 text-center shrink-0">KK${idx + 1}</span>` : ''}
        <input type="text" value="${escapeAttr(value)}" placeholder="${placeholder}" required class="flex-1 px-3.5 py-2.5 text-sm rounded-xl border border-surface1 bg-crust text-ink placeholder:text-ink-muted focus:border-teal outline-none transition">
        ${idx > 0 ? `<button type="button" onclick="removeKKRow(this)" class="p-2 rounded-lg text-ink-muted hover:text-red hover:bg-red/15 transition" title="Hapus KK ini">✕</button>` : ''}
    `;
    container.appendChild(row);
    return row;
}

function removeKKRow(btn) {
    const row = btn.parentElement;
    if (!row || row.dataset.removing === 'true') return;
    row.dataset.removing = 'true';
    runAnim(row, {
        opacity: [1, 0], x: [0, 16], duration: 180, ease: 'inQuad',
        onComplete: () => {
            row.remove();
            document.querySelectorAll('#names-input-container > div').forEach((r, idx) => {
                const tag = r.querySelector('span');
                if (tag) tag.textContent = `KK${idx + 1}`;
            });
        }
    });
}

function getFormNames() {
    return Array.from(document.querySelectorAll('#names-input-container input')).map(i => i.value.trim()).filter(Boolean);
}

function resetForm() {
    editingId = null;
    document.getElementById('form-mode-badge').textContent = 'INPUT BARU';
    document.getElementById('form-title').textContent = 'Tambah Titik Rute';
    document.getElementById('btn-submit-cta').textContent = 'Simpan ke Rute';
    document.getElementById('btn-cancel-edit').classList.add('hidden');
    document.getElementById('form-card').classList.remove('ring-2', 'ring-teal');
    document.getElementById('input-note').value = '';
    setFormCategory('warga', ['']);
}

function startEditMode(id) {
    const item = items.find(i => i.id === id);
    if (!item) return;
    editingId = id;
    document.getElementById('form-mode-badge').textContent = 'MODE EDIT';
    document.getElementById('form-title').textContent = 'Ubah Data Titik Rute';
    document.getElementById('btn-submit-cta').textContent = 'Simpan Perubahan';
    document.getElementById('btn-cancel-edit').classList.remove('hidden');
    const formCard = document.getElementById('form-card');
    formCard.classList.add('ring-2', 'ring-teal');
    document.getElementById('input-note').value = item.note || '';
    setFormCategory(item.category, item.names);
    runAnim(formCard, { scale: [0.985, 1.01, 1], duration: 340, ease: 'outBack(1.5)' });
    if (window.innerWidth < 1024) formCard.scrollIntoView({ behavior: 'smooth' });
}

function cancelEditMode() { resetForm(); }

function handleFormSubmit(e) {
    e.preventDefault();
    const names = getFormNames();
    if (!names.length) return showToast('Masukkan minimal satu nama.', 'error');

    const note = document.getElementById('input-note').value.trim();
    const finalNames = formCategory === 'toko' ? [names[0]] : names;
    let affectedId = null;

    if (editingId) {
        const idx = items.findIndex(i => i.id === editingId);
        if (idx !== -1) {
            affectedId = editingId;
            items[idx] = { ...items[idx], category: formCategory, names: finalNames, note };
        }
        showToast('Perubahan data berhasil disimpan.');
    } else {
        affectedId = generateId();
        items.push({ id: affectedId, category: formCategory, names: finalNames, note });
        showToast('Titik rute baru berhasil disimpan.');
    }

    isSampleMode = false;
    persist();
    resetForm();
    renderAll({ animateCards: false, highlightId: affectedId });
    runAnim('#form-card', { scale: [1, 1.015, 1], duration: 300, ease: 'outQuad' });
}

function renderAll(options = {}) {
    renderMetrics();
    renderRouteList(options);
    if (activeTab === 'preview') renderPreviewTable();
}

function renderMetrics() {
    let totalWargaKK = 0, totalHouses = 0, totalToko = 0;
    items.forEach(item => {
        if (item.category === 'warga') { totalHouses++; totalWargaKK += item.names.length; }
        else { totalToko++; }
    });
    const nextPoints = items.length;
    const nextTotal = totalWargaKK + totalToko;

    animateMetricNumber(document.getElementById('metric-points'), metricCache.points, nextPoints);
    animateMetricNumber(document.getElementById('metric-warga'), metricCache.warga, totalWargaKK);
    animateMetricNumber(document.getElementById('metric-toko'), metricCache.toko, totalToko);
    animateMetricNumber(document.getElementById('metric-total'), metricCache.total, nextTotal);
    document.getElementById('metric-houses-sub').textContent = `dari ${totalHouses} rumah`;

    metricCache = { points: nextPoints, warga: totalWargaKK, toko: totalToko, total: nextTotal };
}

function isFilterActive() {
    return document.getElementById('search-input').value.trim() !== '' || activeFilter !== 'all';
}

function setFilter(filter) {
    activeFilter = filter;
    document.querySelectorAll('.filter-btn').forEach(btn => {
        if (btn.dataset.filter === filter) {
            btn.className = 'filter-btn px-3.5 py-1.5 rounded-full text-xs font-bold bg-teal text-crust transition';
            runAnim(btn, { scale: [0.92, 1], duration: 240, ease: 'outBack(1.8)' });
        } else {
            btn.className = 'filter-btn px-3.5 py-1.5 rounded-full text-xs font-semibold bg-surface0 text-ink-sub border border-surface1 hover:text-ink transition';
        }
    });
    renderRouteList({ animateCards: true });
}

function resetFilters() {
    document.getElementById('search-input').value = '';
    setFilter('all');
}

function renderRouteList(options = {}) {
    const { animateCards = false, highlightId = null } = options;
    const listEl = document.getElementById('route-list');
    const emptyEl = document.getElementById('empty-state');
    const query = document.getElementById('search-input').value.trim().toLowerCase();
    const isFiltered = isFilterActive();

    document.getElementById('sample-banner').classList.toggle('hidden', !(isSampleMode && items.length > 0 && !bannerDismissed));
    document.getElementById('filter-notice').classList.toggle('hidden', !isFiltered);

    if (!items.length) {
        listEl.innerHTML = '';
        emptyEl.classList.remove('hidden');
        runAnim(emptyEl, { opacity: [0, 1], y: [12, 0], duration: 320, ease: 'outExpo' });
        return;
    }
    emptyEl.classList.add('hidden');

    const filtered = items
        .map((item, idx) => ({ item, originalIndex: idx }))
        .filter(({ item }) => {
            if (activeFilter !== 'all' && item.category !== activeFilter) return false;
            if (query) {
                return item.names.some(n => n.toLowerCase().includes(query)) || (item.note || '').toLowerCase().includes(query);
            }
            return true;
        });

    if (!filtered.length) {
        listEl.innerHTML = `<div class="bg-mantle rounded-2xl border border-surface1 p-10 text-center text-sm text-ink-sub">Tidak ada warga atau toko yang cocok dengan pencarian Anda.</div>`;
        return;
    }

    listEl.innerHTML = filtered.map(({ item, originalIndex }) => {
        const isWarga = item.category === 'warga';
        const isMulti = isWarga && item.names.length > 1;
        const isEditing = editingId === item.id;
        const badge = isWarga
            ? `<span class="px-2.5 py-1 rounded-lg text-[11px] font-semibold badge-warga">Warga</span>`
            : `<span class="px-2.5 py-1 rounded-lg text-[11px] font-semibold badge-toko">Toko Kontrak</span>`;

        const namesHtml = isMulti
            ? `<div class="mb-2"><span class="font-mono text-[11px] font-semibold px-2 py-0.5 rounded-md border border-surface1 bg-crust text-teal">1 Rumah • ${item.names.length} KK</span></div>
               <div class="space-y-1.5">${item.names.map((nm, i) => `
                   <div class="flex items-center gap-2.5">
                       <span class="font-mono text-[11px] font-semibold px-1.5 py-0.5 rounded border border-surface1 bg-crust text-teal shrink-0">KK${i + 1}</span>
                       <span class="text-sm sm:text-base font-semibold leading-snug text-ink break-words">${escapeHtml(nm)}</span>
                   </div>`).join('')}</div>`
            : `<h3 class="text-base font-semibold leading-snug text-ink break-words">${escapeHtml(item.names[0])}</h3>`;

        return `
        <article class="route-card bg-surface0 rounded-2xl border ${isEditing ? 'border-teal ring-2 ring-teal/35' : 'border-surface1 hover:border-surface2'} p-5 sm:p-6 flex flex-col sm:flex-row sm:items-start justify-between gap-4" data-index="${originalIndex}" data-id="${item.id}">
            <div class="flex items-start gap-3.5 min-w-0 flex-1">
                <div class="flex items-center gap-2.5 shrink-0">
                    <button type="button" class="drag-handle w-9 h-9 rounded-xl bg-mantle hover:bg-crust border border-surface1 hover:border-teal text-ink-sub hover:text-teal flex items-center justify-center transition ${isFiltered ? 'opacity-40 cursor-not-allowed' : ''}" onpointerdown="startPointerDrag(event, this)" aria-label="Geser urutan rute">
                        <span class="font-mono text-base leading-none pointer-events-none">⠿</span>
                    </button>
                    <span class="font-mono text-sm font-bold text-crust bg-teal rounded-lg px-2.5 py-1.5 leading-none">${pad2(originalIndex + 1)}</span>
                </div>
                <div class="min-w-0 flex-1 pt-0.5">
                    ${namesHtml}
                    ${item.note ? `<p class="text-xs text-ink-sub mt-2.5 flex items-center gap-1.5"><span class="text-yellow">•</span> ${escapeHtml(item.note)}</p>` : ''}
                </div>
            </div>
            <div class="flex sm:flex-col items-center sm:items-end justify-between gap-3 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-surface1/60">
                ${badge}
                <div class="flex items-center gap-1.5">
                    <button type="button" onclick="moveItem(${originalIndex}, -1)" ${isFiltered || originalIndex === 0 ? 'disabled' : ''} class="w-8 h-8 rounded-lg bg-mantle hover:bg-crust border border-surface1 hover:border-teal text-ink-sub hover:text-teal flex items-center justify-center text-xs font-mono transition disabled:opacity-30">↑</button>
                    <button type="button" onclick="moveItem(${originalIndex}, 1)" ${isFiltered || originalIndex === items.length - 1 ? 'disabled' : ''} class="w-8 h-8 rounded-lg bg-mantle hover:bg-crust border border-surface1 hover:border-teal text-ink-sub hover:text-teal flex items-center justify-center text-xs font-mono transition disabled:opacity-30">↓</button>
                    <button type="button" onclick="startEditMode('${item.id}')" class="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-ink-sub hover:text-ink hover:bg-mantle transition">Edit</button>
                    <button type="button" onclick="requestDeleteItem('${item.id}')" class="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-ink-muted hover:text-red hover:bg-red/10 transition">Hapus</button>
                </div>
            </div>
        </article>`;
    }).join('');

    if (animateCards) {
        animateStaggerElements(listEl.querySelectorAll('.route-card'), 360, 380);
    } else if (highlightId) {
        const target = listEl.querySelector(`.route-card[data-id="${highlightId}"]`);
        if (target) {
            runAnim(target, { opacity: [0.4, 1], scale: [0.96, 1], y: [10, 0], duration: 380, ease: 'outBack(1.5)' });
        }
    }
}

function moveItem(index, delta) {
    const target = index + delta;
    if (target < 0 || target >= items.length) return;
    const movedId = items[index].id;
    [items[index], items[target]] = [items[target], items[index]];
    persist();
    renderAll({ animateCards: false, highlightId: movedId });
    showToast('Urutan rute diperbarui.');
}

function setPreviewFormat(fmt) {
    previewFormat = fmt;
    const activeCls = 'flex-1 sm:flex-none px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition bg-teal text-crust';
    const idleCls = 'flex-1 sm:flex-none px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition text-ink-sub hover:text-ink';
    document.getElementById('fmt-simple').className = fmt === 'simple' ? activeCls : idleCls;
    document.getElementById('fmt-2027').className = fmt === '2027' ? activeCls : idleCls;
    document.getElementById('print-page-orientation').textContent = fmt === 'simple'
        ? '@page { size: A4 portrait; margin: 12mm; }'
        : '@page { size: A4 landscape; margin: 10mm; }';
    renderPreviewTable();
}

function renderPreviewTable() {
    const table = document.getElementById('preview-table');
    const footer = document.getElementById('preview-footer');
    const rows = flattenRows(items);

    document.getElementById('preview-subtitle').textContent = previewFormat === 'simple'
        ? 'Daftar Induk Nama — Disusun berurutan sesuai jalur penarik lapangan'
        : 'Template Buku Iuran Sosial Tahun 2027 (Kolom Januari – Desember)';

    if (!rows.length) {
        table.innerHTML = `<tr><td class="py-10 text-center text-ink-sub">Belum ada data untuk ditampilkan.</td></tr>`;
        footer.innerHTML = '';
        return;
    }

    const is2027 = previewFormat === '2027';
    table.innerHTML = `
        <thead>
            <tr class="bg-crust text-ink">
                <th class="py-2.5 px-2 text-center w-12 border border-surface1 font-mono text-xs">No.</th>
                <th class="py-2.5 px-3 border border-surface1">Nama Warga / Toko</th>
                <th class="py-2.5 px-3 w-32 border border-surface1">Kategori</th>
                ${is2027 ? MONTHS_2027.map(m => `<th class="py-2.5 px-1 text-center w-11 border border-surface1 font-mono text-[11px]">${m}</th>`).join('') : ''}
                <th class="py-2.5 px-3 border border-surface1">${is2027 ? 'Ket.' : 'Keterangan'}</th>
            </tr>
        </thead>
        <tbody>
            ${rows.map(r => `
                <tr class="hover:bg-surface0/50">
                    <td class="py-2 px-2 text-center border border-surface1 font-mono text-xs text-ink-sub">${pad2(r.no)}</td>
                    <td class="py-2 px-3 border border-surface1 ${r.isSubKK ? 'pl-6 text-ink-sub' : 'font-semibold text-ink'}">${escapeHtml(r.displayName)}</td>
                    <td class="py-2 px-3 border border-surface1 text-xs ${r.categoryLabel === 'Warga' ? 'text-teal' : 'text-peach'}">${r.categoryLabel}</td>
                    ${is2027 ? MONTHS_2027.map(() => `<td class="py-2 px-1 border border-surface1"></td>`).join('') : ''}
                    <td class="py-2 px-3 border border-surface1 text-xs text-ink-sub">${escapeHtml(r.keterangan)}</td>
                </tr>`).join('')}
        </tbody>
    `;

    const totalWarga = rows.filter(r => r.categoryLabel === 'Warga').length;
    const totalToko = rows.filter(r => r.categoryLabel === 'Toko Kontrak').length;
    footer.innerHTML = `
        <div class="flex flex-wrap items-center gap-5 text-ink">
            <span>Total KK Warga: <strong class="font-mono text-teal">${pad2(totalWarga)}</strong></span>
            <span>Total Toko Kontrak: <strong class="font-mono text-peach">${pad2(totalToko)}</strong></span>
            <span>Total Keseluruhan Pembayar: <strong class="font-mono">${pad2(rows.length)}</strong></span>
        </div>
        <span class="font-mono text-xs text-ink-muted">RT 11 / RW 04 • BUKU 2027</span>
    `;

    animateStaggerElements(table.querySelectorAll('tbody tr'), 260, 280);
}

function openConfirmModal(title, message, onConfirm) {
    document.getElementById('confirm-title').textContent = title;
    document.getElementById('confirm-message').textContent = message;
    confirmAction = onConfirm;
    const modal = document.getElementById('confirm-modal');
    const panel = modal.querySelector('.modal-panel');
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    runAnim(modal, { opacity: [0, 1], duration: 180, ease: 'outQuad' });
    runAnim(panel, { opacity: [0, 1], scale: [0.92, 1], y: [14, 0], duration: 300, ease: 'outBack(1.5)' });
}

function closeConfirmModal() {
    const modal = document.getElementById('confirm-modal');
    if (modal.classList.contains('hidden')) return;
    const panel = modal.querySelector('.modal-panel');
    runAnim(panel, { opacity: [1, 0], scale: [1, 0.94], y: [0, 8], duration: 160, ease: 'inQuad' });
    runAnim(modal, {
        opacity: [1, 0], duration: 170, ease: 'inQuad',
        onComplete: () => {
            modal.classList.add('hidden');
            modal.classList.remove('flex');
            modal.style.opacity = '';
            panel.style.opacity = '';
            panel.style.transform = '';
        }
    });
    confirmAction = null;
}

function requestDeleteItem(id) {
    const item = items.find(i => i.id === id);
    if (!item) return;
    const extra = item.names.length > 1 ? ` beserta ${item.names.length - 1} KK serumah lainnya` : '';
    openConfirmModal('Hapus Titik Rute?', `Hapus "${item.names[0]}"${extra} dari daftar jalur penarik?`, () => {
        const cardEl = document.querySelector(`.route-card[data-id="${id}"]`);
        const finalize = () => {
            if (editingId === id) resetForm();
            items = items.filter(i => i.id !== id);
            isSampleMode = false;
            persist();
            renderAll({ animateCards: false });
            showToast('Data berhasil dihapus.');
        };
        if (cardEl) {
            runAnim(cardEl, { opacity: [1, 0], x: [0, 24], scale: [1, 0.96], duration: 210, ease: 'inQuad', onComplete: finalize });
        } else {
            finalize();
        }
    });
}

function requestClearAll() {
    if (!items.length) return;
    openConfirmModal('Kosongkan Semua Data?', 'Seluruh daftar warga dan toko akan dihapus agar Anda bisa mulai mengisi data asli RT 11 dari awal.', () => {
        items = [];
        isSampleMode = false;
        resetForm();
        persist();
        renderAll({ animateCards: false });
        showToast('Daftar berhasil dikosongkan.');
    });
}

function loadSampleData() {
    items = JSON.parse(JSON.stringify(SAMPLE_DATA));
    isSampleMode = true;
    bannerDismissed = false;
    resetForm();
    persist();
    renderAll({ animateCards: true });
    showToast('5 data contoh berhasil dimuat.');
}

function requestLoadSample() {
    if (!items.length) return loadSampleData();
    openConfirmModal('Muat Data Contoh?', 'Daftar saat ini akan diganti dengan 5 data contoh untuk keperluan simulasi.', loadSampleData);
}

function openImportModal() {
    document.getElementById('import-textarea').value = '';
    const modal = document.getElementById('import-modal');
    const panel = modal.querySelector('.modal-panel');
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    runAnim(modal, { opacity: [0, 1], duration: 180, ease: 'outQuad' });
    runAnim(panel, { opacity: [0, 1], scale: [0.92, 1], y: [16, 0], duration: 300, ease: 'outBack(1.4)' });
    document.getElementById('import-textarea').focus();
}

function closeImportModal() {
    const modal = document.getElementById('import-modal');
    if (modal.classList.contains('hidden')) return;
    const panel = modal.querySelector('.modal-panel');
    runAnim(panel, { opacity: [1, 0], scale: [1, 0.94], y: [0, 10], duration: 160, ease: 'inQuad' });
    runAnim(modal, {
        opacity: [1, 0], duration: 170, ease: 'inQuad',
        onComplete: () => {
            modal.classList.add('hidden');
            modal.classList.remove('flex');
            modal.style.opacity = '';
            panel.style.opacity = '';
            panel.style.transform = '';
        }
    });
}

function processImportText(replaceAll) {
    const parsed = parseImportText(document.getElementById('import-textarea').value);
    if (!parsed.length) return showToast('Tidak ada baris data valid yang ditemukan.', 'error');
    items = replaceAll ? parsed : items.concat(parsed);
    isSampleMode = false;
    persist();
    closeImportModal();
    renderAll({ animateCards: true });
    showToast(`${parsed.length} titik rute berhasil diimpor.`);
}

function handleExportExcel() {
    const rows = flattenRows(items);
    if (!rows.length) return showToast('Belum ada data untuk diekspor.', 'error');
    const filename = exportRowsToExcel(rows, previewFormat);
    showToast(`Berhasil mengunduh ${filename}`);
}

function handlePrintDocument() {
    if (!items.length) return showToast('Belum ada data untuk dicetak.', 'error');
    window.print();
}

async function handleCopyWA() {
    const rows = flattenRows(items);
    if (!rows.length) return showToast('Belum ada data untuk disalin.', 'error');
    try {
        await navigator.clipboard.writeText(buildWhatsAppText(rows));
        showToast('Daftar teks WhatsApp berhasil disalin.');
    } catch {
        showToast('Gagal menyalin teks.', 'error');
    }
}

function handleExportJSON() {
    downloadBackupJSON(items);
    showToast('File cadangan JSON berhasil diunduh.');
}

async function handleImportJSON(event) {
    const file = event.target.files[0];
    if (!file) return;
    try {
        items = await readBackupJSON(file);
        isSampleMode = false;
        resetForm();
        persist();
        renderAll({ animateCards: true });
        showToast(`Berhasil memulihkan ${items.length} titik rute.`);
    } catch {
        showToast('File cadangan JSON tidak valid.', 'error');
    }
    event.target.value = '';
}

function showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    const style = type === 'error' ? 'bg-red text-crust' : (type === 'info' ? 'bg-yellow text-crust' : 'bg-teal text-crust');
    const icon = type === 'error' ? '!' : (type === 'info' ? 'i' : '✓');
    toast.className = `${style} text-xs sm:text-sm font-bold px-4 py-3 rounded-xl shadow-xl flex items-center gap-2.5`;
    toast.innerHTML = `<span class="font-mono">${icon}</span><span>${escapeHtml(message)}</span>`;
    container.appendChild(toast);

    runAnim(toast, { opacity: [0, 1], y: [16, 0], scale: [0.92, 1], duration: 320, ease: 'outBack(1.6)' });

    setTimeout(() => {
        runAnim(toast, {
            opacity: [1, 0], x: [0, 20], duration: 220, ease: 'inQuad',
            onComplete: () => toast.remove()
        });
    }, 2600);
}

Object.assign(window, {
    switchTab, toggleBackupMenu, closeBackupMenu, dismissSampleBanner,
    setFormCategory, addKKRow, removeKKRow, handleFormSubmit, startEditMode, cancelEditMode,
    setFilter, resetFilters, renderRouteList, moveItem,
    startPointerDrag: (e, el) => dragController.start(e, el),
    setPreviewFormat, openImportModal, closeImportModal, processImportText,
    closeConfirmModal, requestDeleteItem, requestClearAll, loadSampleData, requestLoadSample,
    handleExportExcel, handlePrintDocument, handleCopyWA, handleExportJSON, handleImportJSON
});