/* ═══════════════════════════════════════════════════════════════════════════
   QAKit Marketing Website — Interactions
   - Two-state color-scheme toggle synchronized with <meta name="color-scheme">
   - Adaptive responsive navbar (popover when narrow, inline when wide)
   - Interactive product preview tabs & browser install tabs
   - Scroll reveal fallback for browsers without animation-timeline: view()
   ═══════════════════════════════════════════════════════════════════════════ */

(() => {
  'use strict';

  /* ── 1. Two-state Theme Toggle ─────────────────────────────────────────── */
  const metaScheme = document.querySelector('meta[name="color-scheme"]');
  const themeBtn = document.getElementById('themeToggle');
  const systemDarkMQ = window.matchMedia('(prefers-color-scheme: dark)');

  function getStoredScheme() {
    try {
      const value = localStorage.getItem('color-scheme');
      return value === 'light' || value === 'dark' ? value : null;
    } catch {
      return null;
    }
  }

  function getRenderedScheme() {
    const stored = getStoredScheme();
    if (stored) return stored;
    return systemDarkMQ.matches ? 'dark' : 'light';
  }

  function applyScheme(stored) {
    if (!metaScheme) return;
    metaScheme.content = stored ?? 'light dark';
    if (themeBtn) {
      const next = getRenderedScheme() === 'dark' ? 'light' : 'dark';
      themeBtn.setAttribute('aria-label', `Switch to ${next} theme`);
      themeBtn.setAttribute('title', `Switch to ${next} theme`);
    }
  }

  if (themeBtn) {
    applyScheme(getStoredScheme());
    themeBtn.addEventListener('click', () => {
      const current = getRenderedScheme();
      const target = current === 'dark' ? 'light' : 'dark';
      const system = systemDarkMQ.matches ? 'dark' : 'light';
      try {
        if (target === system) {
          localStorage.removeItem('color-scheme');
        } else {
          localStorage.setItem('color-scheme', target);
        }
      } catch {
        // Storage unavailable; still apply in memory.
      }
      applyScheme(target === system ? null : target);
    });
  }

  window.addEventListener('storage', (event) => {
    if (event.key === 'color-scheme') {
      applyScheme(getStoredScheme());
    }
  });

  systemDarkMQ.addEventListener('change', () => {
    if (!getStoredScheme()) {
      applyScheme(null);
    }
  });

  /* ── 2. Adaptive Responsive Navbar ─────────────────────────────────────── */
  const header = document.querySelector('.site-header');
  const headerInner = header?.querySelector('.header-inner');
  const siteMenu = document.getElementById('site-menu');

  if (header && headerInner && siteMenu) {
    let lastHeaderWidth = header.clientWidth;

    const updateNavLayout = () => {
      const wasPopoverOpen = siteMenu.matches?.(':popover-open') ?? false;
      header.classList.add('is-measuring');
      header.classList.add('is-wide');
      siteMenu.removeAttribute('popover');

      const fitsInline = headerInner.scrollWidth <= headerInner.clientWidth;

      if (!fitsInline) {
        header.classList.remove('is-wide');
        siteMenu.setAttribute('popover', 'auto');
        if (wasPopoverOpen && typeof siteMenu.showPopover === 'function') {
          try {
            siteMenu.showPopover();
          } catch {
            // Ignore if already open or unsupported.
          }
        }
      }

      requestAnimationFrame(() => {
        header.classList.remove('is-measuring');
      });
    };

    const resizeObserver = new ResizeObserver((entries) => {
      const currentWidth = header.clientWidth;
      const isWide = header.classList.contains('is-wide');
      if (isWide || currentWidth > lastHeaderWidth || entries.some((e) => e.target === siteMenu)) {
        updateNavLayout();
      }
      lastHeaderWidth = currentWidth;
    });

    resizeObserver.observe(header);
    resizeObserver.observe(siteMenu);
    updateNavLayout();

    // Close mobile popover smoothly when clicking an in-page link.
    siteMenu.addEventListener('click', (event) => {
      const link = event.target.closest('a');
      if (link && !header.classList.contains('is-wide') && typeof siteMenu.hidePopover === 'function') {
        try {
          siteMenu.hidePopover();
        } catch {
          // Ignore if already closed.
        }
      }
    });
  }

  /* ── 3. Accessible Tab Switcher Helper ─────────────────────────────────── */
  function initTabs(tablistSelector) {
    document.querySelectorAll(tablistSelector).forEach((tablist) => {
      const tabs = Array.from(tablist.querySelectorAll('[role="tab"]'));
      if (!tabs.length) return;

      const activate = (tab) => {
        const panelId = tab.getAttribute('aria-controls');
        tabs.forEach((t) => {
          const isSelected = t === tab;
          t.setAttribute('aria-selected', String(isSelected));
          t.setAttribute('tabindex', isSelected ? '0' : '-1');
          const id = t.getAttribute('aria-controls');
          const panel = id ? document.getElementById(id) : null;
          if (panel) {
            panel.classList.toggle('active', isSelected);
            panel.hidden = !isSelected;
          }
        });
        if (panelId) {
          const activePanel = document.getElementById(panelId);
          if (activePanel) activePanel.hidden = false;
        }
      };

      tabs.forEach((tab, index) => {
        tab.addEventListener('click', () => activate(tab));
        tab.addEventListener('keydown', (event) => {
          let nextIndex = -1;
          if (event.key === 'ArrowRight') nextIndex = (index + 1) % tabs.length;
          if (event.key === 'ArrowLeft') nextIndex = (index - 1 + tabs.length) % tabs.length;
          if (event.key === 'Home') nextIndex = 0;
          if (event.key === 'End') nextIndex = tabs.length - 1;
          if (nextIndex !== -1) {
            event.preventDefault();
            tabs[nextIndex].focus();
            activate(tabs[nextIndex]);
          }
        });
      });

      const initiallySelected = tabs.find((t) => t.getAttribute('aria-selected') === 'true') || tabs[0];
      activate(initiallySelected);
    });
  }

  initTabs('[role="tablist"]');

  /* ── 4. Scroll Reveal Fallback (only when native View Timeline missing) ── */
  const supportsScrollTimeline =
    window.CSS &&
    CSS.supports('(animation-timeline: view()) and (animation-range: entry)');
  const prefersNoReducedMotion = window.matchMedia('(prefers-reduced-motion: no-preference)').matches;

  if (!supportsScrollTimeline && prefersNoReducedMotion && 'IntersectionObserver' in window) {
    const items = document.querySelectorAll('.reveal');
    items.forEach((el) => el.classList.add('js-reveal-init'));

    const observer = new IntersectionObserver(
      (entries, obs) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('js-reveal-visible');
            obs.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -30px 0px' }
    );

    items.forEach((el) => observer.observe(el));
  }
})();
