let animeLib = null;

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export async function initMotion() {
  if (prefersReducedMotion()) return;
  try {
    animeLib = await import('https://cdn.jsdelivr.net/npm/animejs/+esm');
  } catch {
    animeLib = null;
  }
  bindGlobalInteractions();
}

function runAnimate(targets, params) {
  if (prefersReducedMotion() || !animeLib?.animate || !targets) return;
  try {
    animeLib.animate(targets, params);
  } catch {
    // Fallback aman tanpa mengganggu fungsi utama
  }
}

function bindGlobalInteractions() {
  // Efek tekan-pantul pada tombol
  document.addEventListener('pointerdown', (e) => {
    if (!(e.target instanceof Element)) return;
    const btn = e.target.closest('button, label[for="inputRestoreJson"]');
    if (!btn || btn.disabled) return;
    runAnimate(btn, {
      scale: [1, 0.96],
      duration: 110,
      ease: 'outQuad',
    });
  });

  document.addEventListener('pointerup', (e) => {
    if (!(e.target instanceof Element)) return;
    const btn = e.target.closest('button, label[for="inputRestoreJson"]');
    if (!btn) return;
    runAnimate(btn, {
      scale: 1,
      duration: 240,
      ease: 'outBack',
    });
  });

  // Hover halus pada metric-card & route-card (non-dragging)
  document.addEventListener(
    'pointerenter',
    (e) => {
      if (!(e.target instanceof Element)) return;
      if (document.body.classList.contains('is-dragging')) return;
      if (!e.target.matches('.metric-card, .route-card')) return;
      runAnimate(e.target, {
        y: -2,
        duration: 180,
        ease: 'outQuad',
      });
    },
    true
  );

  document.addEventListener(
    'pointerleave',
    (e) => {
      if (!(e.target instanceof Element)) return;
      if (!e.target.matches('.metric-card, .route-card')) return;
      runAnimate(e.target, {
        y: 0,
        duration: 200,
        ease: 'outQuad',
      });
    },
    true
  );
}

export function animateCounter(el, targetValue) {
  if (!el) return;
  const fromVal = parseInt(el.textContent || '0', 10) || 0;
  if (prefersReducedMotion() || !animeLib?.animate || fromVal === targetValue) {
    el.textContent = String(targetValue);
    return;
  }
  const obj = { val: fromVal };
  runAnimate(obj, {
    val: targetValue,
    duration: 380,
    ease: 'outExpo',
    onUpdate: () => {
      el.textContent = String(Math.round(obj.val));
    },
  });
}

export function animateListEntrance(selector) {
  if (prefersReducedMotion() || !animeLib?.animate) return;
  const els = document.querySelectorAll(selector);
  if (!els.length) return;
  runAnimate(els, {
    opacity: [0, 1],
    y: [10, 0],
    duration: 280,
    delay: animeLib.stagger ? animeLib.stagger(28) : 0,
    ease: 'outQuad',
  });
}

export function animateModalOpen(cardEl) {
  if (!cardEl) return;
  runAnimate(cardEl, {
    opacity: [0, 1],
    scale: [0.95, 1],
    y: [8, 0],
    duration: 220,
    ease: 'outBack',
  });
}

export function animateToast(el) {
  if (!el) return;
  runAnimate(el, {
    opacity: [0, 1],
    y: [14, 0],
    duration: 220,
    ease: 'outBack',
  });
}
