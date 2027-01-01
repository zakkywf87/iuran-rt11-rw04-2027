export function initDragAndDrop({ container, canDrag, onBlocked, onReorder }) {
  let dragging = null;

  function cleanup(commit) {
    if (!dragging) return;

    const { card, ghost, placeholder, fromIndex } = dragging;

    let toIndex = fromIndex;
    if (commit && placeholder.parentNode === container) {
      const children = Array.from(container.children).filter((el) => el !== card);
      toIndex = children.indexOf(placeholder);
    }

    ghost.remove();
    placeholder.remove();
    card.style.display = '';
    card.style.transform = '';
    document.body.classList.remove('is-dragging');

    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', onPointerUp);
    window.removeEventListener('pointercancel', onPointerCancel);
    window.removeEventListener('blur', onPointerCancel);
    window.removeEventListener('keydown', onKeyDown);

    dragging = null;

    if (commit && toIndex !== -1 && toIndex !== fromIndex) {
      onReorder(fromIndex, toIndex);
    }
  }

  function onPointerMove(e) {
    if (!dragging) return;
    const { ghost, placeholder, offsetX, offsetY, card } = dragging;

    ghost.style.left = `${Math.round(e.clientX - offsetX)}px`;
    ghost.style.top = `${Math.round(e.clientY - offsetY)}px`;

    const siblings = Array.from(container.querySelectorAll('.route-card')).filter(
      (el) => el !== card
    );

    let inserted = false;
    for (const sibling of siblings) {
      const rect = sibling.getBoundingClientRect();
      const midY = rect.top + rect.height / 2;
      if (e.clientY < midY) {
        container.insertBefore(placeholder, sibling);
        inserted = true;
        break;
      }
    }
    if (!inserted) {
      container.appendChild(placeholder);
    }
  }

  function onPointerUp() {
    cleanup(true);
  }

  function onPointerCancel() {
    cleanup(false);
  }

  function onKeyDown(e) {
    if (e.key === 'Escape') {
      cleanup(false);
    }
  }

  container.addEventListener('pointerdown', (e) => {
    if (!(e.target instanceof Element)) return;
    const handle = e.target.closest('.drag-handle');
    if (!handle) return;

    if (!canDrag()) {
      onBlocked?.();
      return;
    }

    const card = handle.closest('.route-card');
    if (!card) return;

    e.preventDefault();

    // Reset sisa animasi hover sebelum mengambil ukuran
    card.style.transform = '';
    const rect = card.getBoundingClientRect();
    const cards = Array.from(container.querySelectorAll('.route-card'));
    const fromIndex = cards.indexOf(card);

    const placeholder = document.createElement('div');
    placeholder.className = 'drag-placeholder';
    placeholder.style.height = `${Math.round(rect.height)}px`;

    const ghost = card.cloneNode(true);
    ghost.classList.remove('route-card');
    ghost.classList.add('drag-ghost');
    ghost.style.width = `${Math.round(rect.width)}px`;
    ghost.style.height = `${Math.round(rect.height)}px`;
    ghost.style.left = `${Math.round(rect.left)}px`;
    ghost.style.top = `${Math.round(rect.top)}px`;

    card.parentNode.insertBefore(placeholder, card);
    card.style.display = 'none';
    document.body.appendChild(ghost);
    document.body.classList.add('is-dragging');

    dragging = {
      card,
      ghost,
      placeholder,
      fromIndex,
      offsetX: e.clientX - rect.left,
      offsetY: e.clientY - rect.top,
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerCancel);
    window.addEventListener('blur', onPointerCancel);
    window.addEventListener('keydown', onKeyDown);
  });
}
