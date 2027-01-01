// help.js — Lightweight client-side quick-jump search & hash routing for QAKit User Guide (web edition)
(() => {
  'use strict';

  const searchWrap = document.getElementById('helpSearch');
  const toggleBtn = document.getElementById('helpSearchToggle');
  const input = document.getElementById('helpSearchInput');
  const clearBtn = document.getElementById('helpSearchClear');
  const kbdHint = document.getElementById('helpSearchKbd');
  const resultsEl = document.getElementById('helpSearchResults');

  if (!searchWrap || !input || !resultsEl) return;

  function scrollOffset() {
    const header = document.querySelector('.site-header');
    return (header ? header.getBoundingClientRect().height : 68) + 20;
  }

  function scrollToElement(el, instant = false) {
    if (!el) return;
    const top = Math.max(0, el.getBoundingClientRect().top + window.scrollY - scrollOffset());
    window.scrollTo({ top, behavior: instant ? 'auto' : 'smooth' });
  }

  function normalizeText(str) {
    return (str || '').replace(/\s+/g, ' ').trim();
  }

  function extractReadableText(root) {
    if (!root) return '';
    const parts = [];
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      const t = node.nodeValue.trim();
      if (t) parts.push(t);
    }
    return normalizeText(parts.join(' '));
  }

  function buildIndex() {
    const entries = [];
    const sections = document.querySelectorAll('.help-doc .content .section');

    sections.forEach((section) => {
      const h2 = section.querySelector('h2');
      const sectionTitle = normalizeText(h2?.textContent || '');
      const sectionId = section.id || '';
      const subText = normalizeText(section.querySelector('.h2-sub')?.textContent || '');

      let current = {
        sectionTitle,
        sectionId,
        heading: sectionTitle,
        anchor: section,
        bodyParts: subText ? [subText] : [],
        isSection: true,
      };
      entries.push(current);

      const children = Array.from(section.children);
      for (const el of children) {
        if (el.tagName === 'H2' || el.classList.contains('h2-sub')) continue;

        if (el.tagName === 'H3' || el.tagName === 'H4') {
          current = {
            sectionTitle,
            sectionId,
            heading: normalizeText(el.textContent),
            anchor: el,
            bodyParts: [],
            isSection: false,
            level: el.tagName,
          };
          entries.push(current);
          continue;
        }

        if (el.classList.contains('feat-grid')) {
          el.querySelectorAll('.card').forEach((card) => {
            const titleEl = card.querySelector('.card-title');
            const title = normalizeText(titleEl?.textContent || '');
            const clone = card.cloneNode(true);
            clone.querySelector('.card-title')?.remove();
            const cardBody = extractReadableText(clone);
            entries.push({
              sectionTitle,
              sectionId,
              heading: title || current.heading,
              anchor: card,
              bodyParts: cardBody ? [cardBody] : [],
              isSection: false,
              level: 'CARD',
            });
          });
          continue;
        }

        const txt = extractReadableText(el);
        if (txt) current.bodyParts.push(txt);
      }
    });

    return entries.map((e) => {
      const body = e.bodyParts.join(' ');
      return {
        ...e,
        body,
        headingLower: e.heading.toLowerCase(),
        sectionLower: e.sectionTitle.toLowerCase(),
        bodyLower: body.toLowerCase(),
      };
    });
  }

  const contentEl = document.querySelector('.help-doc .content');
  const sections = Array.from(document.querySelectorAll('.help-doc .content .section'));
  const navLinks = Array.from(document.querySelectorAll('.help-doc .hero-nav a[href^="#"]'));
  const rulesSubNav = document.getElementById('rulesSubNav');
  const rulesSubLinks = Array.from(document.querySelectorAll('#rulesSubNav a[href^="#"]'));

  let showAllMode = false;
  let activeSectionId = sections[0]?.id || '';

  function isRulesSection(section) {
    return !!section && (section.id === 'rules' || section.dataset.parentSection === 'rules');
  }

  const pagerEl = document.createElement('nav');
  pagerEl.className = 'help-pager';
  pagerEl.setAttribute('aria-label', 'Help page navigation');
  contentEl?.appendChild(pagerEl);

  function sectionLabel(section) {
    return normalizeText(section?.querySelector('h2')?.textContent || '');
  }

  function resolveHashTarget(rawHash) {
    const id = decodeURIComponent((rawHash || '').replace(/^#/, ''));
    if (!id) return { section: sections[0] || null, target: null };
    const exact = document.getElementById(id);
    if (!exact) return { section: sections[0] || null, target: null };
    const owner = exact.classList.contains('section') ? exact : exact.closest('.section');
    return { section: owner || sections[0] || null, target: exact === owner ? null : exact };
  }

  function renderPager() {
    pagerEl.replaceChildren();
    if (!sections.length) return;

    if (showAllMode) {
      const toggleBtnAll = document.createElement('button');
      toggleBtnAll.type = 'button';
      toggleBtnAll.className = 'help-pager-mode';
      toggleBtnAll.textContent = 'Single-page view';
      toggleBtnAll.addEventListener('click', () => {
        showAllMode = false;
        showSection(activeSectionId, { scrollTop: true, updateHash: false });
      });
      pagerEl.append(toggleBtnAll);
      return;
    }

    const idx = Math.max(0, sections.findIndex((s) => s.id === activeSectionId));
    const prev = idx > 0 ? sections[idx - 1] : null;
    const next = idx < sections.length - 1 ? sections[idx + 1] : null;

    if (prev) {
      const a = document.createElement('a');
      a.className = 'help-pager-btn help-pager-prev';
      a.href = '#' + prev.id;
      const arrow = document.createElement('span');
      arrow.setAttribute('aria-hidden', 'true');
      arrow.textContent = '←';
      const copy = document.createElement('span');
      const small = document.createElement('small');
      small.textContent = 'Previous';
      copy.append(small, document.createTextNode(sectionLabel(prev)));
      a.append(arrow, copy);
      pagerEl.appendChild(a);
    }

    const viewAllBtn = document.createElement('button');
    viewAllBtn.type = 'button';
    viewAllBtn.className = 'help-pager-mode';
    viewAllBtn.textContent = 'View all pages';
    viewAllBtn.addEventListener('click', () => {
      showAllMode = true;
      contentEl?.classList.remove('is-paged');
      sections.forEach((s) => { s.hidden = false; });
      if (rulesSubNav) rulesSubNav.hidden = true;
      navLinks.forEach((l) => {
        l.classList.remove('is-active');
        l.removeAttribute('aria-current');
      });
      renderPager();
      scrollToElement(document.getElementById(activeSectionId), true);
    });
    pagerEl.appendChild(viewAllBtn);

    if (next) {
      const a = document.createElement('a');
      a.className = 'help-pager-btn help-pager-next';
      a.href = '#' + next.id;
      const copy = document.createElement('span');
      const small = document.createElement('small');
      small.textContent = 'Next';
      copy.append(small, document.createTextNode(sectionLabel(next)));
      const arrow = document.createElement('span');
      arrow.setAttribute('aria-hidden', 'true');
      arrow.textContent = '→';
      a.append(copy, arrow);
      pagerEl.appendChild(a);
    }
  }

  function showSection(sectionId, opts = {}) {
    const targetSection = sections.find((s) => s.id === sectionId) || sections[0];
    if (!targetSection) return;
    activeSectionId = targetSection.id;
    const inRules = isRulesSection(targetSection);

    if (!showAllMode) {
      contentEl?.classList.add('is-paged');
      sections.forEach((s) => {
        s.hidden = s.id !== activeSectionId;
      });
    } else {
      contentEl?.classList.remove('is-paged');
      sections.forEach((s) => {
        s.hidden = false;
      });
    }

    const activeTopHref = inRules ? '#rules' : '#' + activeSectionId;
    navLinks.forEach((link) => {
      const isActive = !showAllMode && link.getAttribute('href') === activeTopHref;
      link.classList.toggle('is-active', isActive);
      if (isActive) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });

    if (rulesSubNav) {
      rulesSubNav.hidden = showAllMode || !inRules;
    }
    rulesSubLinks.forEach((link) => {
      const isActive = !showAllMode && link.getAttribute('href') === '#' + activeSectionId;
      link.classList.toggle('is-active', isActive);
      if (isActive) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });

    renderPager();

    if (opts.updateHash && history.replaceState) {
      history.replaceState(null, '', '#' + (opts.hashId || activeSectionId));
    }

    if (opts.scrollTarget) {
      requestAnimationFrame(() => scrollToElement(opts.scrollTarget, opts.instant));
    } else if (opts.scrollTop) {
      window.scrollTo({ top: 0, behavior: opts.instant ? 'auto' : 'smooth' });
    }
  }

  function applyCurrentHash(instant = false) {
    const { section, target } = resolveHashTarget(location.hash);
    if (!section) return;
    if (showAllMode) {
      scrollToElement(target || section, instant);
      activeSectionId = section.id;
      return;
    }
    showSection(section.id, {
      scrollTarget: target,
      scrollTop: !target && !!location.hash,
      instant,
    });
  }

  document.addEventListener('click', (e) => {
    const link = e.target.closest('.help-doc a[href^="#"]');
    if (!link) return;
    const href = link.getAttribute('href');
    if (!href || href === '#') return;
    const { section, target } = resolveHashTarget(href);
    if (!section) return;
    e.preventDefault();
    if (history.pushState) {
      history.pushState(null, '', href);
    } else {
      location.hash = href;
    }
    showSection(section.id, {
      scrollTarget: target,
      scrollTop: true,
      instant: true,
    });
  });

  window.addEventListener('hashchange', () => applyCurrentHash(true));

  const index = buildIndex();
  let activeIdx = -1;
  let currentMatches = [];
  let highlightTimer = null;

  function scoreEntry(entry, queryLower, tokens) {
    let score = 0;
    const h = entry.headingLower;
    const s = entry.sectionLower;
    const b = entry.bodyLower;

    if (h === queryLower) score += 120;
    else if (h.includes(queryLower)) score += 70;
    if (s.includes(queryLower) && entry.isSection) score += 45;
    if (b.includes(queryLower)) score += 28;

    let matchedAll = true;
    for (const tok of tokens) {
      const inH = h.includes(tok);
      const inS = s.includes(tok);
      const inB = b.includes(tok);
      if (!inH && !inS && !inB) {
        matchedAll = false;
        continue;
      }
      if (inH) score += 22;
      else if (inS) score += 8;
      if (inB) score += 6;
    }

    if (!matchedAll) return 0;
    if (entry.isSection) score += 3;
    return score;
  }

  function makeSnippet(text, tokens, maxLen = 110) {
    if (!text) return '';
    const lower = text.toLowerCase();
    let bestPos = -1;
    for (const tok of tokens) {
      const idx = lower.indexOf(tok);
      if (idx !== -1 && (bestPos === -1 || idx < bestPos)) bestPos = idx;
    }
    if (bestPos === -1) {
      return text.length > maxLen ? text.slice(0, maxLen).trimEnd() + '…' : text;
    }
    const start = Math.max(0, bestPos - 34);
    const end = Math.min(text.length, start + maxLen);
    let snippet = text.slice(start, end).trim();
    if (start > 0) snippet = '…' + snippet;
    if (end < text.length) snippet += '…';
    return snippet;
  }

  function appendHighlighted(parent, text, tokens) {
    if (!text) return;
    if (!tokens.length) {
      parent.appendChild(document.createTextNode(text));
      return;
    }
    const escaped = tokens
      .slice()
      .sort((a, b) => b.length - a.length)
      .map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    const re = new RegExp('(' + escaped.join('|') + ')', 'ig');
    let last = 0;
    let m;
    while ((m = re.exec(text)) !== null) {
      if (m.index > last) {
        parent.appendChild(document.createTextNode(text.slice(last, m.index)));
      }
      const mark = document.createElement('mark');
      mark.textContent = m[0];
      parent.appendChild(mark);
      last = m.index + m[0].length;
    }
    if (last < text.length) {
      parent.appendChild(document.createTextNode(text.slice(last)));
    }
  }

  function setOpen(open) {
    resultsEl.hidden = !open;
    input.setAttribute('aria-expanded', String(open));
    if (!open) {
      activeIdx = -1;
      input.removeAttribute('aria-activedescendant');
    }
  }

  function updateControls() {
    const hasValue = input.value.length > 0;
    if (clearBtn) clearBtn.hidden = !hasValue;
    if (kbdHint) kbdHint.hidden = hasValue || document.activeElement === input;
  }

  function setActive(idx) {
    const options = resultsEl.querySelectorAll('.help-search-item');
    options.forEach((el, i) => {
      const selected = i === idx;
      el.classList.toggle('is-active', selected);
      el.setAttribute('aria-selected', String(selected));
      if (selected) {
        el.scrollIntoView({ block: 'nearest' });
        input.setAttribute('aria-activedescendant', el.id);
      }
    });
    activeIdx = idx;
    if (idx < 0) input.removeAttribute('aria-activedescendant');
  }

  function jumpToEntry(entry) {
    if (!entry?.anchor) return;
    setOpen(false);

    document.querySelectorAll('.help-search-hit').forEach((el) => {
      el.classList.remove('help-search-hit');
    });
    if (highlightTimer) {
      clearTimeout(highlightTimer);
      highlightTimer = null;
    }

    const target = entry.anchor;
    const targetSectionId = entry.sectionId || target.closest?.('.section')?.id || activeSectionId;
    const hashId = target.id || targetSectionId;

    if (!showAllMode && targetSectionId && targetSectionId !== activeSectionId) {
      showSection(targetSectionId, { updateHash: true, hashId, instant: true });
    } else if (hashId && history.replaceState) {
      history.replaceState(null, '', '#' + hashId);
    }

    requestAnimationFrame(() => {
      scrollToElement(target, false);
      void target.offsetWidth;
      target.classList.add('help-search-hit');
      highlightTimer = setTimeout(() => {
        target.classList.remove('help-search-hit');
      }, 1800);
    });

    if (window.matchMedia('(max-width: 780px)').matches) {
      searchWrap.classList.remove('is-expanded');
    }
  }

  function renderResults(rawQuery) {
    const query = normalizeText(rawQuery);
    const queryLower = query.toLowerCase();
    const tokens = queryLower.split(/\s+/).filter(Boolean);

    resultsEl.replaceChildren();
    currentMatches = [];
    activeIdx = -1;

    if (!tokens.length) {
      setOpen(false);
      return;
    }

    const scored = [];
    for (const entry of index) {
      const score = scoreEntry(entry, queryLower, tokens);
      if (score > 0) scored.push({ entry, score });
    }
    scored.sort((a, b) => b.score - a.score);

    const limited = scored.slice(0, 12);
    currentMatches = limited.map((s) => s.entry);

    if (!limited.length) {
      const empty = document.createElement('div');
      empty.className = 'help-search-empty';
      empty.textContent = `No matches for “${query}”`;
      resultsEl.appendChild(empty);
      setOpen(true);
      return;
    }

    const list = document.createElement('div');
    list.className = 'help-search-list';
    list.setAttribute('role', 'listbox');
    list.setAttribute('aria-label', 'Search results');

    limited.forEach(({ entry }, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.role = 'option';
      btn.id = `help-search-opt-${idx}`;
      btn.className = 'help-search-item';
      btn.setAttribute('aria-selected', 'false');

      const top = document.createElement('div');
      top.className = 'help-search-item-top';

      const title = document.createElement('span');
      title.className = 'help-search-item-title';
      appendHighlighted(title, entry.heading, tokens);
      top.appendChild(title);

      if (!entry.isSection && entry.sectionTitle) {
        const crumb = document.createElement('span');
        crumb.className = 'help-search-item-section';
        crumb.textContent = entry.sectionTitle;
        top.appendChild(crumb);
      }

      btn.appendChild(top);

      const snippetText = makeSnippet(entry.body, tokens);
      if (snippetText) {
        const snip = document.createElement('div');
        snip.className = 'help-search-item-snippet';
        appendHighlighted(snip, snippetText, tokens);
        btn.appendChild(snip);
      }

      btn.addEventListener('mouseenter', () => setActive(idx));
      btn.addEventListener('click', () => jumpToEntry(entry));
      list.appendChild(btn);
    });

    resultsEl.appendChild(list);

    const footer = document.createElement('div');
    footer.className = 'help-search-foot';
    const countText = scored.length > limited.length
      ? `Showing ${limited.length} of ${scored.length} matches`
      : `${scored.length} ${scored.length === 1 ? 'match' : 'matches'}`;
    const countSpan = document.createElement('span');
    countSpan.textContent = countText;
    const hintSpan = document.createElement('span');
    hintSpan.textContent = '↑↓ navigate · ↵ jump · Esc close';
    footer.append(countSpan, hintSpan);
    resultsEl.appendChild(footer);

    setOpen(true);
    setActive(0);
  }

  function focusSearch() {
    searchWrap.classList.add('is-expanded');
    input.focus();
    input.select();
    updateControls();
    if (input.value.trim()) renderResults(input.value);
  }

  function clearSearch() {
    input.value = '';
    setOpen(false);
    updateControls();
    input.focus();
  }

  toggleBtn?.addEventListener('click', () => {
    const expanding = !searchWrap.classList.contains('is-expanded');
    searchWrap.classList.toggle('is-expanded', expanding);
    if (expanding) {
      input.focus();
      updateControls();
      if (input.value.trim()) renderResults(input.value);
    } else {
      setOpen(false);
    }
  });

  input.addEventListener('input', () => {
    updateControls();
    renderResults(input.value);
  });

  input.addEventListener('focus', () => {
    updateControls();
    if (input.value.trim()) renderResults(input.value);
  });

  input.addEventListener('blur', () => updateControls());

  input.addEventListener('keydown', (e) => {
    if (e.isComposing) return;
    if (e.key === 'ArrowDown') {
      if (!currentMatches.length) return;
      e.preventDefault();
      setActive((activeIdx + 1) % currentMatches.length);
    } else if (e.key === 'ArrowUp') {
      if (!currentMatches.length) return;
      e.preventDefault();
      setActive((activeIdx - 1 + currentMatches.length) % currentMatches.length);
    } else if (e.key === 'Enter') {
      if (!currentMatches.length) return;
      e.preventDefault();
      jumpToEntry(currentMatches[activeIdx >= 0 ? activeIdx : 0]);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      if (input.value) {
        input.value = '';
        updateControls();
      }
      setOpen(false);
      searchWrap.classList.remove('is-expanded');
      input.blur();
    }
  });

  clearBtn?.addEventListener('click', clearSearch);

  document.addEventListener('click', (e) => {
    if (!searchWrap.contains(e.target)) {
      setOpen(false);
      if (!input.value) searchWrap.classList.remove('is-expanded');
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.isComposing) return;
    const tag = (e.target?.tagName || '').toLowerCase();
    const isEditable = tag === 'input' || tag === 'textarea' || e.target?.isContentEditable;
    if ((e.key === 'k' || e.key === 'K') && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      focusSearch();
    } else if (e.key === '/' && !isEditable && !e.metaKey && !e.ctrlKey && !e.altKey) {
      e.preventDefault();
      focusSearch();
    }
  });

  updateControls();
  applyCurrentHash(true);
})();
