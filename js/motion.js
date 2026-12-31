import { pad2 } from './data.js';

export function getAnimeAPI() {
    return window.anime && typeof window.anime.animate === 'function' ? window.anime : null;
}

export function prefersReducedMotion() {
    return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function runAnim(targets, params) {
    const api = getAnimeAPI();
    if (!api || !targets || prefersReducedMotion()) {
        if (params && typeof params.onComplete === 'function') params.onComplete();
        return null;
    }
    try {
        return api.animate(targets, params);
    } catch (err) {
        console.warn('Anime.js fallback:', err);
        if (params && typeof params.onComplete === 'function') params.onComplete();
        return null;
    }
}

export function animateMetricNumber(el, fromVal, toVal) {
    if (!el) return;
    if (fromVal === toVal || !getAnimeAPI() || prefersReducedMotion()) {
        el.textContent = pad2(toVal);
        return;
    }
    const counter = { val: fromVal };
    runAnim(counter, {
        val: toVal,
        duration: 460,
        ease: 'outExpo',
        onUpdate: () => { el.textContent = pad2(Math.round(counter.val)); },
        onComplete: () => { el.textContent = pad2(toVal); }
    });
    runAnim(el, {
        scale: [1, 1.12, 1],
        duration: 340,
        ease: 'outBack(1.6)'
    });
}

export function initGlobalMicroInteractions(isDraggingFn) {
    document.addEventListener('pointerdown', (e) => {
        if (!(e.target instanceof Element)) return;
        const btn = e.target.closest('button, label[class*="cursor-pointer"]');
        if (!btn || btn.disabled || btn.classList.contains('drag-handle')) return;
        runAnim(btn, { scale: 0.95, duration: 110, ease: 'outQuad' });
    });

    const releaseButton = (e) => {
        if (!(e.target instanceof Element)) return;
        const btn = e.target.closest('button, label[class*="cursor-pointer"]');
        if (!btn || btn.classList.contains('drag-handle')) return;
        runAnim(btn, { scale: 1, duration: 300, ease: 'outBack(1.8)' });
    };
    document.addEventListener('pointerup', releaseButton);
    document.addEventListener('pointercancel', releaseButton);

    document.addEventListener('focusin', (e) => {
        if (!(e.target instanceof Element)) return;
        const field = e.target.closest('input, textarea');
        if (!field) return;
        runAnim(field, { scale: [0.992, 1], duration: 240, ease: 'outQuad' });
    });

    document.addEventListener('pointerenter', (e) => {
        if (e.pointerType !== 'mouse' || isDraggingFn()) return;
        if (!(e.target instanceof Element) || !e.target.matches('.metric-card, .route-card')) return;
        runAnim(e.target, { y: -3, duration: 220, ease: 'outQuad' });
    }, true);

    document.addEventListener('pointerleave', (e) => {
        if (e.pointerType !== 'mouse' || isDraggingFn()) return;
        if (!(e.target instanceof Element) || !e.target.matches('.metric-card, .route-card')) return;
        runAnim(e.target, { y: 0, duration: 260, ease: 'outExpo' });
    }, true);
}

export function playEntranceAnimations() {
    const api = getAnimeAPI();
    if (!api || prefersReducedMotion()) return;

    runAnim('#app-header', { opacity: [0, 1], y: [-12, 0], duration: 420, ease: 'outExpo' });
    runAnim('.metric-card', {
        opacity: [0, 1],
        y: [16, 0],
        scale: [0.97, 1],
        duration: 480,
        delay: api.stagger(65, { start: 80 }),
        ease: 'outExpo'
    });
    runAnim('#form-card', { opacity: [0, 1], x: [-14, 0], duration: 480, delay: 140, ease: 'outExpo' });
}

export function animateStaggerElements(elements, maxTotalDelay = 360, duration = 380) {
    const api = getAnimeAPI();
    if (!api || !elements.length || prefersReducedMotion()) return;
    const step = Math.min(40, Math.floor(maxTotalDelay / Math.max(elements.length, 1)));
    runAnim(elements, {
        opacity: [0, 1],
        y: [12, 0],
        duration,
        delay: api.stagger(step),
        ease: 'outExpo'
    });
}