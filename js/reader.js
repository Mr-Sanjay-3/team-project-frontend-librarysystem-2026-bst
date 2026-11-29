/* Two-page book reader controller */
(function (global) {
  const ACSA = (global.ACSA = global.ACSA || {});
  const loadReadableBook = ACSA.loadReadableBook;
  const BUILTIN_READER_BOOKS = ACSA.BUILTIN_READER_BOOKS || [];

  const STORAGE_LAMP_KEY = 'acsa_credil_candlelight_v1';
  const STORAGE_DESK_KEY = 'acsa_credil_reading_desk_v1';
  const STORAGE_PROGRESS_PREFIX = 'acsa_credil_progress_';
  const STORAGE_NOTES_PREFIX = 'acsa_credil_notes_';

  const state = {
    book: null,
    spreadIndex: 0, // Each spread shows 2 pages: [spreadIndex*2, spreadIndex*2 + 1]
    fontSizeRem: 1.12,
    viewMode: 'spread'
  };

  const els = {
    shell: document.querySelector('.reader-shell'),
    lampToggle: document.getElementById('lamp-toggle'),
    contentKind: document.getElementById('reader-content-kind'),
    bookTitle: document.getElementById('reader-book-title'),
    bookAuthor: document.getElementById('reader-book-author'),
    loading: document.getElementById('reader-loading'),
    codex: document.getElementById('open-codex'),
    leftTitle: document.getElementById('left-running-title'),
    rightChapter: document.getElementById('right-running-chapter'),
    leftPageNum: document.getElementById('left-page-num'),
    rightPageNum: document.getElementById('right-page-num'),
    leftContent: document.getElementById('left-page-content'),
    rightContent: document.getElementById('right-page-content'),
    prevBtn: document.getElementById('prev-spread-btn'),
    nextBtn: document.getElementById('next-spread-btn'),
    progressLabel: document.getElementById('progress-label'),
    progressFill: document.getElementById('progress-fill'),
    externalLink: document.getElementById('external-source-link'),
    scanModeBtn: document.getElementById('scan-mode-btn'),
    spreadView: document.getElementById('spread-view'),
    scanView: document.getElementById('scan-view'),
    iaFrame: document.getElementById('ia-embed-frame'),
    scanExternalLink: document.getElementById('scan-external-link'),
    fontDecBtn: document.getElementById('font-dec-btn'),
    fontIncBtn: document.getElementById('font-inc-btn'),
    toggleNotesBtn: document.getElementById('toggle-notes-btn'),
    lecternLayout: document.getElementById('lectern-layout'),
    marginaliaDrawer: document.getElementById('marginalia-drawer'),
    marginaliaInput: document.getElementById('marginalia-input'),
    marginaliaStatus: document.getElementById('marginalia-status'),
    clearNotesBtn: document.getElementById('clear-notes-btn'),
    toggleShelfBtn: document.getElementById('toggle-shelf-drawer'),
    switcherModal: document.getElementById('shelf-switcher-modal'),
    builtinList: document.getElementById('builtin-books-list'),
    savedReaderList: document.getElementById('saved-reader-list')
  };

  function escapeHtml(value) {
    return String(value)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#39;');
  }

  function formatPageHtml(text, isVeryFirstPage = false) {
    if (!text) {
      return '<p style="opacity:0.55;font-style:italic;text-align:center;margin-top:4rem;">— End of Folio —</p>';
    }
    const paragraphs = text.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
    return paragraphs
      .map((para, idx) => {
        const cls = isVeryFirstPage && idx === 0 ? ' class="is-first-para"' : '';
        return `<p${cls}>${escapeHtml(para).replace(/\n/g, '<br>')}</p>`;
      })
      .join('');
  }

  function totalSpreads() {
    if (!state.book) return 1;
    return Math.max(1, Math.ceil(state.book.pages.length / 2));
  }

  function saveProgress() {
    if (!state.book) return;
    try {
      localStorage.setItem(`${STORAGE_PROGRESS_PREFIX}${state.book.id}`, String(state.spreadIndex));
    } catch { /* ignore */ }
  }

  function loadProgress(bookId) {
    try {
      const saved = Number(localStorage.getItem(`${STORAGE_PROGRESS_PREFIX}${bookId}`));
      return Number.isFinite(saved) && saved >= 0 ? saved : 0;
    } catch {
      return 0;
    }
  }

  function renderSpread(animate = true) {
    if (!state.book) return;
    const maxSpread = totalSpreads() - 1;
    state.spreadIndex = Math.max(0, Math.min(state.spreadIndex, maxSpread));

    const leftIdx = state.spreadIndex * 2;
    const rightIdx = leftIdx + 1;

    if (animate && els.codex) {
      els.codex.classList.add('is-turning');
      setTimeout(() => els.codex.classList.remove('is-turning'), 200);
    }

    els.leftTitle.textContent = state.book.title.slice(0, 32);
    els.rightChapter.textContent = state.book.source.toUpperCase();
    els.leftPageNum.textContent = `p. ${leftIdx + 1}`;
    els.rightPageNum.textContent = rightIdx < state.book.pages.length ? `p. ${rightIdx + 1}` : 'End';

    els.leftContent.innerHTML = formatPageHtml(state.book.pages[leftIdx], leftIdx === 0);
    els.rightContent.innerHTML = formatPageHtml(state.book.pages[rightIdx], false);

    els.prevBtn.disabled = state.spreadIndex <= 0;
    els.nextBtn.disabled = state.spreadIndex >= maxSpread;

    const pct = Math.round(((state.spreadIndex + 1) / totalSpreads()) * 100);
    els.progressLabel.textContent = `Spread ${state.spreadIndex + 1} of ${totalSpreads()} (${state.book.pages.length} pages)`;
    els.progressFill.style.width = `${pct}%`;

    saveProgress();
  }

  function loadNotesForBook(bookId) {
    try {
      els.marginaliaInput.value = localStorage.getItem(`${STORAGE_NOTES_PREFIX}${bookId}`) || '';
      els.marginaliaStatus.textContent = els.marginaliaInput.value ? 'Loaded saved notes' : 'Ready for notes';
    } catch {
      els.marginaliaInput.value = '';
    }
  }

  function renderSwitcherModal() {
    els.builtinList.innerHTML = BUILTIN_READER_BOOKS.map((b) => `
      <li>
        <div class="desk-item-info">
          <strong>${escapeHtml(b.title)}</strong>
          <span>${escapeHtml(b.author)} &bull; ${escapeHtml(b.source)}</span>
        </div>
        <div class="desk-item-actions">
          <a href="reader.html?id=${encodeURIComponent(b.id)}" class="desk-mini-btn">Read</a>
        </div>
      </li>
    `).join('');

    let saved = [];
    try {
      saved = JSON.parse(localStorage.getItem(STORAGE_DESK_KEY) || '[]');
    } catch { saved = []; }

    if (saved.length === 0) {
      els.savedReaderList.innerHTML = '<li><span style="opacity:0.7">No books bookmarked on your Reading Desk yet.</span></li>';
      return;
    }

    els.savedReaderList.innerHTML = saved.map((b) => {
      const qs = new URLSearchParams({
        id: b.id || '',
        title: b.title || '',
        author: b.author || '',
        source: b.source || 'Open Library',
        key: b.workKey || '',
        ia: b.iaId || '',
        public: b.publicScan ? 'true' : 'false'
      });
      return `
        <li>
          <div class="desk-item-info">
            <strong>${escapeHtml(b.title)}</strong>
            <span>${escapeHtml(b.author)} &bull; ${escapeHtml(b.source)}</span>
          </div>
          <div class="desk-item-actions">
            <a href="reader.html?${qs.toString()}" class="desk-mini-btn">Read</a>
          </div>
        </li>
      `;
    }).join('');
  }

  function switchViewMode(mode) {
    state.viewMode = mode;
    document.querySelectorAll('[data-view-mode]').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.viewMode === mode);
    });

    if (mode === 'scan' && state.book?.embedUrl) {
      els.spreadView.classList.add('is-hidden');
      els.scanView.classList.remove('is-hidden');
      if (els.iaFrame.src === 'about:blank') {
        els.iaFrame.src = state.book.embedUrl;
      }
    } else {
      els.scanView.classList.add('is-hidden');
      els.spreadView.classList.remove('is-hidden');
    }
  }

  function bindEvents() {
    if (els.lampToggle) {
      try {
        els.lampToggle.checked = localStorage.getItem(STORAGE_LAMP_KEY) === 'dark';
      } catch { /* ignore */ }
      els.lampToggle.addEventListener('change', () => {
        try {
          localStorage.setItem(STORAGE_LAMP_KEY, els.lampToggle.checked ? 'dark' : 'light');
        } catch { /* ignore */ }
      });
    }

    els.prevBtn.addEventListener('click', () => {
      state.spreadIndex -= 1;
      renderSpread(true);
    });

    els.nextBtn.addEventListener('click', () => {
      state.spreadIndex += 1;
      renderSpread(true);
    });

    document.addEventListener('keydown', (e) => {
      if (document.activeElement === els.marginaliaInput) return;
      if (e.key === 'ArrowRight' && state.viewMode === 'spread') {
        state.spreadIndex += 1;
        renderSpread(true);
      } else if (e.key === 'ArrowLeft' && state.viewMode === 'spread') {
        state.spreadIndex -= 1;
        renderSpread(true);
      } else if (e.key === 'Escape') {
        closeSwitcher();
      }
    });

    els.fontDecBtn.addEventListener('click', () => {
      state.fontSizeRem = Math.max(0.88, +(state.fontSizeRem - 0.08).toFixed(2));
      els.shell.style.setProperty('--reader-font-size', `${state.fontSizeRem}rem`);
    });

    els.fontIncBtn.addEventListener('click', () => {
      state.fontSizeRem = Math.min(1.52, +(state.fontSizeRem + 0.08).toFixed(2));
      els.shell.style.setProperty('--reader-font-size', `${state.fontSizeRem}rem`);
    });

    document.querySelectorAll('[data-font-choice]').forEach((btn) => {
      btn.addEventListener('click', () => {
        els.shell.dataset.fontMode = btn.dataset.fontChoice;
        document.querySelectorAll('[data-font-choice]').forEach((b) => {
          b.classList.toggle('is-active', b === btn);
        });
      });
    });

    document.querySelectorAll('[data-view-mode]').forEach((btn) => {
      btn.addEventListener('click', () => switchViewMode(btn.dataset.viewMode));
    });

    els.toggleNotesBtn.addEventListener('click', () => {
      const opening = els.marginaliaDrawer.classList.contains('is-hidden');
      els.marginaliaDrawer.classList.toggle('is-hidden', !opening);
      els.lecternLayout.classList.toggle('has-notes', opening);
      els.toggleNotesBtn.classList.toggle('is-active', opening);
    });

    els.marginaliaInput.addEventListener('input', () => {
      if (!state.book) return;
      try {
        localStorage.setItem(`${STORAGE_NOTES_PREFIX}${state.book.id}`, els.marginaliaInput.value);
        els.marginaliaStatus.textContent = 'Saved locally';
      } catch { /* ignore */ }
    });

    els.clearNotesBtn.addEventListener('click', () => {
      els.marginaliaInput.value = '';
      if (state.book) {
        try {
          localStorage.removeItem(`${STORAGE_NOTES_PREFIX}${state.book.id}`);
        } catch { /* ignore */ }
      }
      els.marginaliaStatus.textContent = 'Cleared';
    });

    els.toggleShelfBtn.addEventListener('click', () => {
      renderSwitcherModal();
      els.switcherModal.hidden = false;
      requestAnimationFrame(() => els.switcherModal.classList.add('is-open'));
    });

    document.querySelectorAll('[data-close-switcher]').forEach((el) => {
      el.addEventListener('click', closeSwitcher);
    });
  }

  function closeSwitcher() {
    els.switcherModal.classList.remove('is-open');
    setTimeout(() => {
      els.switcherModal.hidden = true;
    }, 240);
  }

  async function init() {
    bindEvents();

    const params = new URLSearchParams(window.location.search);
    const bookParams = {
      id: params.get('id') || 'builtin:frankenstein',
      title: params.get('title') || '',
      author: params.get('author') || '',
      year: params.get('year') || '',
      source: params.get('source') || '',
      workKey: params.get('key') || '',
      iaId: params.get('ia') || '',
      publicScan: params.get('public') === 'true'
    };

    els.loading.classList.remove('is-hidden');
    try {
      const loaded = await loadReadableBook(bookParams);
      state.book = loaded;

      document.title = `${loaded.title} — ACSA Credil Reading Room`;
      els.contentKind.textContent = loaded.contentKind.toUpperCase();
      els.bookTitle.textContent = loaded.title;
      els.bookAuthor.textContent = `${loaded.author} • ${loaded.year} • ${loaded.source}`;
      els.externalLink.href = loaded.externalUrl;

      if (loaded.embedUrl) {
        els.scanModeBtn.classList.remove('is-hidden');
        els.scanExternalLink.href = `https://archive.org/details/${encodeURIComponent(loaded.iaId)}`;
      }

      const savedSpread = loadProgress(loaded.id);
      state.spreadIndex = Math.min(savedSpread, totalSpreads() - 1);
      renderSpread(false);
      loadNotesForBook(loaded.id);
    } finally {
      els.loading.classList.add('is-hidden');
    }
  }

  init();
})(window);

