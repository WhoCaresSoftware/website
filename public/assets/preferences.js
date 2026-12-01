/* Runs before styles: resolve the theme without hiding the document. */
(() => {
  'use strict';
  const root = document.documentElement;
  const media = window.matchMedia('(prefers-color-scheme: dark)');
  const read = (key, allowed, fallback) => {
    try {
      const value = localStorage.getItem(`wcs-${key}`);
      return allowed.includes(value) ? value : fallback;
    } catch { return fallback; }
  };
  const save = (key, value) => {
    try { localStorage.setItem(`wcs-${key}`, value); } catch { /* Session choice still works. */ }
  };
  let theme = read('theme', ['system', 'light', 'dark'], 'system');
  let updateControls = () => {};
  // Each meta tag already carries its scheme's color, so only a manual theme
  // needs to override them; system mode restores the authored values without
  // forcing a style recalculation during load.
  const authored = new Map();
  const applyTheme = () => {
    const resolved = theme === 'system' ? (media.matches ? 'dark' : 'light') : theme;
    root.dataset.wcsTheme = resolved;
    const updateChrome = () => {
      const metas = document.querySelectorAll('meta[name="theme-color"]');
      metas.forEach(meta => { if (!authored.has(meta)) authored.set(meta, meta.getAttribute('content')); });
      if (theme === 'system') { metas.forEach(meta => meta.setAttribute('content', authored.get(meta))); return; }
      const color = getComputedStyle(root).getPropertyValue('--wcs-page-background').trim();
      if (color) metas.forEach(meta => meta.setAttribute('content', color));
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', updateChrome, { once: true });
    else updateChrome();
    updateControls();
  };
  applyTheme();
  media.addEventListener('change', applyTheme);

  document.addEventListener('DOMContentLoaded', () => {
    // Each language has its own static page; the build writes the Greek copy.
    // Remember an explicit choice so the first-visit redirect never overrides it.
    // The other language is a full page load, so keep the reader's place: the
    // smallest element with an id under the top of the viewport, and how far
    // into it they were. Greek runs longer, so a pixel offset would drift.
    const languageControl = document.getElementById('language');
    languageControl.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => {
        save('language', link.hreflang);
        if (link.hreflang === root.lang) return;
        const anchor = [...document.querySelectorAll('main [id], body')]
          .map(element => ({ element, box: element.getBoundingClientRect() }))
          .filter(({ box }) => box.height > 0 && box.top <= 0 && box.bottom > 0)
          .sort((a, b) => a.box.height - b.box.height)[0];
        if (!anchor || window.scrollY < 1) return;
        try {
          sessionStorage.setItem('wcs-language-place', JSON.stringify({
            to: new URL(link.href, location.href).pathname,
            id: anchor.element.id,
            progress: -anchor.box.top / anchor.box.height
          }));
        } catch { /* The new page opens at the top. */ }
      });
    });
    let place = null;
    try {
      place = JSON.parse(sessionStorage.getItem('wcs-language-place'));
      sessionStorage.removeItem('wcs-language-place');
    } catch { /* Nothing to restore. */ }
    if (place?.to === location.pathname && !location.hash) {
      const restore = () => {
        const element = place.id ? document.getElementById(place.id) : document.body;
        if (!element) return;
        const box = element.getBoundingClientRect();
        window.scrollTo({ top: window.scrollY + box.top + box.height * place.progress, behavior: 'instant' });
      };
      requestAnimationFrame(restore);
      // Fonts and images can still move the layout; settle once more after load,
      // unless the reader has already started scrolling.
      let moved = false;
      ['wheel', 'touchstart', 'keydown'].forEach(type => window.addEventListener(type, () => { moved = true; }, { once: true, passive: true }));
      window.addEventListener('load', () => { if (!moved) restore(); }, { once: true });
    }
    const themeControl = document.getElementById('theme');
    updateControls = () => {
      const el = root.lang === 'el';
      const dark = root.dataset.wcsTheme === 'dark';
      const themeLabel = el
        ? (dark ? 'Αλλαγή σε φωτεινή εμφάνιση' : 'Αλλαγή σε σκοτεινή εμφάνιση')
        : (dark ? 'Switch to light theme' : 'Switch to dark theme');
      themeControl.setAttribute('aria-label', themeLabel);
      themeControl.title = themeLabel;
    };
    themeControl.addEventListener('click', () => {
      theme = root.dataset.wcsTheme === 'dark' ? 'light' : 'dark';
      save('theme', theme);
      applyTheme();
    });
    updateControls();
    document.querySelector('.preferences').hidden = false;
    document.querySelectorAll('a[href^="https://"]').forEach(link => { link.target = '_blank'; link.rel = 'noopener noreferrer'; });
  });
})();
