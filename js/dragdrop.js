export function createDragController({ getListEl, isBlocked, onBlocked, onReorder, onCancel }) {
    let dragState = null;

    function start(e, handleEl) {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        if (dragState) cleanup(true);

        if (isBlocked()) {
            onBlocked();
            return;
        }

        const cardEl = handleEl.closest('.route-card');
        const listEl = getListEl();
        if (!cardEl || !listEl) return;

        e.preventDefault();
        cardEl.style.transform = '';

        const rect = cardEl.getBoundingClientRect();
        const startIndex = parseInt(cardEl.dataset.index, 10);

        const ghostEl = cardEl.cloneNode(true);
        ghostEl.classList.add('drag-ghost');
        ghostEl.style.left = Math.round(rect.left) + 'px';
        ghostEl.style.top = Math.round(rect.top) + 'px';
        ghostEl.style.width = Math.round(rect.width) + 'px';
        ghostEl.style.height = Math.round(rect.height) + 'px';
        document.body.appendChild(ghostEl);

        const placeholderEl = document.createElement('div');
        placeholderEl.className = 'drag-placeholder-slot';
        placeholderEl.style.height = Math.round(rect.height) + 'px';
        listEl.insertBefore(placeholderEl, cardEl);

        cardEl.style.display = 'none';
        document.body.style.userSelect = 'none';

        dragState = {
            pointerId: e.pointerId,
            cardEl,
            listEl,
            ghostEl,
            placeholderEl,
            startIndex,
            offsetY: e.clientY - rect.top,
            fixedLeft: Math.round(rect.left)
        };

        window.addEventListener('pointermove', onPointerMove, { passive: false });
        window.addEventListener('pointerup', onPointerUp);
        window.addEventListener('pointercancel', onPointerCancel);
        window.addEventListener('blur', onBlur);
        window.addEventListener('keydown', onKeyDown);
    }

    function onPointerMove(e) {
        if (!dragState || e.pointerId !== dragState.pointerId) return;
        e.preventDefault();

        dragState.ghostEl.style.top = Math.round(e.clientY - dragState.offsetY) + 'px';
        dragState.ghostEl.style.left = dragState.fixedLeft + 'px';

        const siblings = Array.from(dragState.listEl.children).filter(
            el => el.classList.contains('route-card') && el !== dragState.cardEl && el.style.display !== 'none'
        );

        let inserted = false;
        for (const otherCard of siblings) {
            const rect = otherCard.getBoundingClientRect();
            if (e.clientY < rect.top + rect.height / 2) {
                if (dragState.placeholderEl.nextElementSibling !== otherCard) {
                    dragState.listEl.insertBefore(dragState.placeholderEl, otherCard);
                }
                inserted = true;
                break;
            }
        }
        if (!inserted) {
            dragState.listEl.appendChild(dragState.placeholderEl);
        }
    }

    function onPointerUp(e) {
        if (!dragState || e.pointerId !== dragState.pointerId) return;
        cleanup(false);
    }

    function onPointerCancel(e) {
        if (!dragState || e.pointerId !== dragState.pointerId) return;
        cleanup(true);
    }

    function onBlur() {
        if (dragState) cleanup(true);
    }

    function onKeyDown(e) {
        if (dragState && e.key === 'Escape') {
            e.preventDefault();
            cleanup(true);
            onCancel();
        }
    }

    function cleanup(cancelled) {
        if (!dragState) return;
        const { cardEl, listEl, ghostEl, placeholderEl, startIndex } = dragState;

        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerUp);
        window.removeEventListener('pointercancel', onPointerCancel);
        window.removeEventListener('blur', onBlur);
        window.removeEventListener('keydown', onKeyDown);
        document.body.style.userSelect = '';

        let newIndex = startIndex;
        if (!cancelled && placeholderEl.parentNode === listEl) {
            const ordered = Array.from(listEl.children).filter(
                el => el === placeholderEl || (el.classList.contains('route-card') && el !== cardEl)
            );
            newIndex = ordered.indexOf(placeholderEl);
        }

        if (ghostEl?.parentNode) ghostEl.parentNode.removeChild(ghostEl);
        if (placeholderEl?.parentNode) placeholderEl.parentNode.removeChild(placeholderEl);
        if (cardEl) cardEl.style.display = '';

        dragState = null;

        if (!cancelled && newIndex !== -1 && newIndex !== startIndex) {
            onReorder(startIndex, newIndex);
        }
    }

    return {
        start,
        isDragging: () => Boolean(dragState)
    };
}