
(function (global) {
  const ACSA = (global.ACSA = global.ACSA || {});
  const BOOK_CATEGORIES = ACSA.BOOK_CATEGORIES || [];
  const fetchCollectionBooks = ACSA.fetchCollectionBooks;

  const STORAGE_DESK_KEY = 'reading_desk_v1';
  const STORAGE_LAMP_KEY = 'candlelight_v1';

  const state = {
    activeCategory: BOOK_CATEGORIES[0],
    activeSubTopic: null,
    customQuery: '',
    source: 'all',
    page: 1,
    baseBooks: [],
    books: [],
    abortController: null,
    modalBook: null,
    savedBooks: loadSavedDesk()
  };

  const els = {
    lampToggle: document.getElementById('lamp-toggle'),
    categoryGrid: document.getElementById('category-cards-grid'),
    booksGrid: document.getElementById('collection-books-grid'),
    subtopicsRow: document.getElementById('subtopics-row'),
    loadingState: document.getElementById('shelf-loading-state'),
    notice: document.getElementById('shelf-notice'),
    loadMoreBtn: document.getElementById('load-more-btn'),
    wingKicker: document.getElementById('active-wing-kicker'),
    wingTitle: document.getElementById('active-wing-title'),
    wingDesc: document.getElementById('active-wing-desc'),
    telemetryOl: document.getElementById('telemetry-ol'),
    telemetryGx: document.getElementById('telemetry-gx'),
    searchForm: document.getElementById('collection-search-form'),
    searchInput: document.getElementById('collection-search-input'),
    deskCountBadge: document.getElementById('desk-count-badge'),
    openDeskBtn: document.getElementById('open-desk-btn'),
    savedDeskList: document.getElementById('saved-desk-list'),
    deskEmptyMsg: document.getElementById('desk-empty-msg'),
    clearDeskBtn: document.getElementById('clear-desk-btn'),
    liveModal: document.getElementById('live-folio-modal'),
    deskModal: document.getElementById('desk-modal'),
    modalCoverSlot: document.getElementById('modal-cover-slot'),
    modalSourceEyebrow: document.getElementById('modal-source-eyebrow'),
    modalBookTitle: document.getElementById('modal-book-title'),
    modalBookAuthor: document.getElementById('modal-book-author'),
    modalBookSummary: document.getElementById('modal-book-summary'),
    modalBookSubjects: document.getElementById('modal-book-subjects'),
    modalReadLink: document.getElementById('modal-read-link'),
    modalDownloadLink: document.getElementById('modal-download-link'),
    modalSaveBtn: document.getElementById('modal-save-btn')
  };

  function loadSavedDesk() {
    try {
      const raw = localStorage.getItem(STORAGE_DESK_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  function persistSavedDesk() {
    try {
      localStorage.setItem(STORAGE_DESK_KEY, JSON.stringify(state.savedBooks));
    } catch {
      // Ignore storage quota errors
    }
    updateDeskBadge();
  }

  function isBookSaved(bookId) {
    return state.savedBooks.some((b) => b.id === bookId);
  }

  function buildReaderUrl(book) {
    const params = new URLSearchParams({
      id: book.id || '',
      title: book.title || '',
      author: book.author || '',
      year: book.year || '',
      source: book.source || 'Open Library',
      key: book.workKey || '',
      ia: book.iaId || '',
      public: book.publicScan ? 'true' : 'false'
    });
    return `reader.html?${params.toString()}`;
  }

  function toggleSaveBook(book) {
    if (!book) return;
    if (isBookSaved(book.id)) {
      state.savedBooks = state.savedBooks.filter((b) => b.id !== book.id);
    } else {
      state.savedBooks.unshift({
        id: book.id,
        title: book.title,
        author: book.author,
        source: book.source,
        workKey: book.workKey || '',
        iaId: book.iaId || '',
        publicScan: Boolean(book.publicScan),
        readUrl: book.readUrl
      });
    }
    persistSavedDesk();
    syncSaveButtonsUI();
    renderDeskDrawer();
  }

  function updateDeskBadge() {
    if (!els.deskCountBadge) return;
    els.deskCountBadge.textContent = String(state.savedBooks.length).padStart(2, '0');
  }

  function syncSaveButtonsUI() {
    document.querySelectorAll('.card-btn-save[data-book-id]').forEach((btn) => {
      const saved = isBookSaved(btn.dataset.bookId);
      btn.classList.toggle('is-saved', saved);
      btn.innerHTML = saved ? '&#9829;' : '&#9825;';
      btn.title = saved ? 'Remove from Reading Desk' : 'Save to Reading Desk';
    });

    if (state.modalBook && els.modalSaveBtn) {
      const saved = isBookSaved(state.modalBook.id);
      els.modalSaveBtn.textContent = saved ? 'Saved on Reading Desk ✓' : 'Save to Reading Desk';
    }
  }

  function escapeHtml(value) {
    return String(value)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#39;');
  }

  function renderCategoryCards() {
    els.categoryGrid.innerHTML = BOOK_CATEGORIES.map((cat) => {
      const activeClass = state.activeCategory?.id === cat.id && !state.customQuery ? 'is-active' : '';
      return `
        <button type="button" class="wing-select-card ${activeClass}" data-category-id="${cat.id}">
          <div class="wing-art-stage">
            <img src="${escapeHtml(cat.image)}" alt="${escapeHtml(cat.title)} vintage illustration" loading="lazy">
          </div>
          <div class="wing-card-top">
            <span class="wing-num">${escapeHtml(cat.wingNumber)}</span>
            <span class="wing-pill">${escapeHtml(cat.badge)}</span>
          </div>
          <h3>${escapeHtml(cat.title)}</h3>
          <p>${escapeHtml(cat.description)}</p>
          <span class="wing-card-cta">Explore Wing &rarr;</span>
        </button>
      `;
    }).join('');
  }

  function renderSubTopics() {
    if (!state.activeCategory || state.customQuery) {
      els.subtopicsRow.innerHTML = '';
      return;
    }

    const chips = [
      `<button type="button" class="subtopic-chip ${!state.activeSubTopic ? 'is-active' : ''}" data-subtopic="">All ${escapeHtml(state.activeCategory.title)}</button>`,
      ...state.activeCategory.subTopics.map((topic) => {
        const active = state.activeSubTopic === topic ? 'is-active' : '';
        return `<button type="button" class="subtopic-chip ${active}" data-subtopic="${escapeHtml(topic)}">${escapeHtml(topic)}</button>`;
      })
    ];

    els.subtopicsRow.innerHTML = chips.join('');
  }

  function buildEmbossedCoverHtml(book, extraClass = '') {
    return `
      <div class="tactile-book ${escapeHtml(book.toneClass)} ${extraClass}">
        <span class="tactile-spine"></span>
        <div class="tactile-cover">
          <span class="book-source-ribbon">${escapeHtml(book.source)}</span>
          <span class="tactile-year">${escapeHtml(book.year)}</span>
          <h3 class="tactile-cover-title">${escapeHtml(book.title)}</h3>
          <span class="tactile-cover-rule"></span>
          <span class="tactile-cover-author">${escapeHtml(book.author)}</span>
        </div>
        <span class="tactile-pages"></span>
      </div>
    `;
  }

  function buildBookCoverHtml(book) {
    if (!book.coverUrl) {
      return `<div class="live-cover-stage">${buildEmbossedCoverHtml(book)}</div>`;
    }

    const sourceBadgeClass = book.sourceKey === 'gutendex' ? 'is-gutendex' : '';
    return `
      <div class="live-cover-stage">
        <div class="live-cover-frame">
          <img src="${escapeHtml(book.coverUrl)}"
               alt="Cover of ${escapeHtml(book.title)}"
               loading="lazy"
               data-fallback-book-id="${escapeHtml(book.id)}">
          <span class="cover-source-tag ${sourceBadgeClass}">${escapeHtml(book.source)}</span>
        </div>
      </div>
    `;
  }

  function renderBooks() {
    if (state.books.length === 0) {
      els.booksGrid.innerHTML = '';
      return;
    }

    els.booksGrid.innerHTML = state.books
      .map((book) => {
        const saved = isBookSaved(book.id);
        const subjectLabel = book.subjects[0] || (state.activeCategory?.title || 'General Archive');
        const availClass = book.isFullText ? 'is-open' : 'is-borrow';

        return `
          <article class="live-book-card" data-book-id="${escapeHtml(book.id)}">
            ${buildBookCoverHtml(book)}
            <div class="book-card-body">
              <div class="book-meta-row">
                <span class="subject-pill">${escapeHtml(subjectLabel)}</span>
                <span class="availability-pill ${availClass}">${escapeHtml(book.availability)}</span>
              </div>
              <h4 class="book-title">${escapeHtml(book.title)}</h4>
              <p class="book-author">${escapeHtml(book.author)} &bull; ${escapeHtml(book.year)}</p>
              <p class="book-blurb">${escapeHtml(book.summary.slice(0, 125))}${book.summary.length > 125 ? '...' : ''}</p>
              <div class="book-card-actions">
                <a href="${escapeHtml(buildReaderUrl(book))}" class="card-btn-inspect">Read Book</a>
                <button type="button" class="card-btn-save" style="width:auto;padding:0 0.65rem;font-size:0.86rem;" data-inspect-id="${escapeHtml(book.id)}" title="Inspect Folio Dossier">Dossier</button>
                <button type="button"
                        class="card-btn-save ${saved ? 'is-saved' : ''}"
                        data-book-id="${escapeHtml(book.id)}"
                        title="${saved ? 'Remove from Reading Desk' : 'Save to Reading Desk'}">
                  ${saved ? '&#9829;' : '&#9825;'}
                </button>
              </div>
            </div>
          </article>
        `;
      })
      .join('');

    els.booksGrid.querySelectorAll('img[data-fallback-book-id]').forEach((img) => {
      img.addEventListener('error', () => {
        const book = state.books.find((b) => b.id === img.dataset.fallbackBookId);
        const stage = img.closest('.live-cover-stage');
        if (book && stage) {
          stage.innerHTML = buildEmbossedCoverHtml(book);
        }
      });
    });
  }

  function updateTelemetry(result) {
    if (state.source === 'gutendex') {
      els.telemetryOl.textContent = 'Open Library: Off';
    } else if (result.pendingApis?.has('openlibrary')) {
      els.telemetryOl.textContent = 'Open Library: Summoning...';
    } else if (result.counts.openlibrary !== null) {
      els.telemetryOl.textContent = `Open Library: ${result.counts.openlibrary.toLocaleString()} records`;
    } else {
      els.telemetryOl.textContent = 'Open Library: Unavailable';
    }

    if (state.source === 'openlibrary') {
      els.telemetryGx.textContent = 'Gutendex: Off';
    } else if (result.pendingApis?.has('gutendex')) {
      els.telemetryGx.textContent = 'Gutendex: Summoning...';
    } else if (result.counts.gutendex !== null) {
      els.telemetryGx.textContent = `Gutendex: ${result.counts.gutendex.toLocaleString()} editions`;
    } else {
      els.telemetryGx.textContent = 'Gutendex: Timed Out';
    }
  }

  function applyPayload(result, append) {
    if (append) {
      const existingIds = new Set(state.baseBooks.map((b) => b.id));
      const fresh = result.books.filter((b) => !existingIds.has(b.id));
      state.books = [...state.baseBooks, ...fresh];
    } else {
      state.books = result.books;
    }

    updateTelemetry(result);

    if (state.books.length > 0) {
      els.loadingState.classList.add('is-hidden');
      renderBooks();
    }

    if (result.warnings.length > 0 && state.books.length > 0) {
      els.notice.textContent = `Archive note: ${result.warnings.join(', ')} — displaying available volumes.`;
      els.notice.classList.remove('is-hidden');
    } else if (result.warnings.length > 0 && result.pendingApis.size === 0 && state.books.length === 0) {
      els.notice.textContent = `Could not reach ${result.warnings.join(', ')}. Please try another subject or search term.`;
      els.notice.classList.remove('is-hidden');
    } else if (result.pendingApis.size === 0 && state.books.length === 0) {
      els.notice.textContent = 'No volumes matched that archival query. Try another subject chip or search term.';
      els.notice.classList.remove('is-hidden');
    }
  }

  async function loadBooks({ append = false, scrollToShelf = false } = {}) {
    if (state.abortController) {
      state.abortController.abort();
    }
    state.abortController = new AbortController();

    if (scrollToShelf) {
      document.getElementById('books-shelf-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    if (!append) {
      state.page = 1;
      state.baseBooks = [];
      state.books = [];
      els.booksGrid.innerHTML = '';
    } else {
      state.baseBooks = [...state.books];
    }

    els.notice.classList.add('is-hidden');
    els.loadingState.classList.remove('is-hidden');
    els.loadMoreBtn.classList.add('is-hidden');

    const queryPair = state.customQuery
      ? { openLibraryParams: { q: state.customQuery }, gutendexQuery: state.customQuery }
      : state.activeSubTopic
        ? { openLibraryParams: { q: state.activeSubTopic }, gutendexQuery: state.activeSubTopic }
        : {
          openLibraryParams: state.activeCategory.openLibraryParams,
          gutendexQuery: state.activeCategory.gutendexQuery
        };

    try {
      const finalResult = await fetchCollectionBooks({
        ...queryPair,
        source: state.source,
        page: state.page,
        signal: state.abortController.signal,
        onUpdate: (partial) => applyPayload(partial, append)
      });

      applyPayload(finalResult, append);
      if (finalResult.books.length >= 6) {
        els.loadMoreBtn.classList.remove('is-hidden');
      }
    } catch (err) {
      if (err.name === 'AbortError') return;
      els.notice.textContent = `Could not reach APIs right now (${err.message}).`;
      els.notice.classList.remove('is-hidden');
    } finally {
      els.loadingState.classList.add('is-hidden');
    }
  }

  function selectCategory(categoryId, scrollToShelf = true) {
    const found = BOOK_CATEGORIES.find((c) => c.id === categoryId);
    if (!found) return;

    state.activeCategory = found;
    state.activeSubTopic = null;
    state.customQuery = '';
    els.searchInput.value = '';

    els.wingKicker.textContent = `${found.wingNumber} • ${found.badge.toUpperCase()}`;
    els.wingTitle.textContent = found.title;
    els.wingDesc.textContent = found.description;

    try {
      const url = new URL(window.location.href);
      url.searchParams.set('type', found.id);
      url.searchParams.delete('q');
      window.history.replaceState({}, '', url);
    } catch { /* ignore on restricted origins */ }

    renderCategoryCards();
    renderSubTopics();
    loadBooks({ append: false, scrollToShelf });
  }

  function openBookModal(bookId) {
    const book = state.books.find((b) => b.id === bookId);
    if (!book) return;
    state.modalBook = book;

    els.modalSourceEyebrow.textContent = `${book.source.toUpperCase()} • ${book.availability.toUpperCase()}`;
    els.modalBookTitle.textContent = book.title;
    els.modalBookAuthor.textContent = `${book.author} • ${book.year}`;
    els.modalBookSummary.textContent = book.summary;

    if (book.coverUrl) {
      els.modalCoverSlot.innerHTML = `
        <div class="live-cover-frame" style="width:170px;height:242px;margin:0 auto;">
          <img src="${escapeHtml(book.coverUrl)}" alt="${escapeHtml(book.title)}">
        </div>
      `;
    } else {
      els.modalCoverSlot.innerHTML = buildEmbossedCoverHtml(book, 'is-large');
    }

    const subjects = book.subjects.length ? book.subjects : [state.activeCategory?.title || 'Archive'];
    els.modalBookSubjects.innerHTML = subjects.map((s) => `<span>${escapeHtml(s)}</span>`).join('');

    els.modalReadLink.href = buildReaderUrl(book);
    els.modalReadLink.removeAttribute('target');
    els.modalReadLink.textContent = 'Read Inside Archive →';
    if (book.downloadUrl) {
      els.modalDownloadLink.href = book.downloadUrl;
      els.modalDownloadLink.classList.remove('is-hidden');
    } else {
      els.modalDownloadLink.classList.add('is-hidden');
    }

    syncSaveButtonsUI();
    openModal(els.liveModal);
  }

  function renderDeskDrawer() {
    const items = state.savedBooks;
    els.deskEmptyMsg.classList.toggle('is-hidden', items.length > 0);
    els.clearDeskBtn.classList.toggle('is-hidden', items.length === 0);

    els.savedDeskList.innerHTML = items.map((b) => `
      <li>
        <div class="desk-item-info">
          <strong>${escapeHtml(b.title)}</strong>
          <span>${escapeHtml(b.author)} &bull; ${escapeHtml(b.source)}</span>
        </div>
        <div class="desk-item-actions">
          <a href="${escapeHtml(buildReaderUrl(b))}" class="desk-mini-btn">Read</a>
          <button type="button" class="desk-mini-btn" data-remove-desk="${escapeHtml(b.id)}">&times;</button>
        </div>
      </li>
    `).join('');
  }

  function openModal(modalEl) {
    if (!modalEl) return;
    modalEl.hidden = false;
    requestAnimationFrame(() => modalEl.classList.add('is-open'));
  }

  function closeModal(modalEl) {
    if (!modalEl) return;
    modalEl.classList.remove('is-open');
    setTimeout(() => {
      modalEl.hidden = true;
    }, 250);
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

    els.categoryGrid.addEventListener('click', (e) => {
      const card = e.target.closest('[data-category-id]');
      if (card) {
        selectCategory(card.dataset.categoryId, true);
      }
    });

    els.subtopicsRow.addEventListener('click', (e) => {
      const chip = e.target.closest('[data-subtopic]');
      if (!chip) return;
      state.activeSubTopic = chip.dataset.subtopic || null;
      renderSubTopics();
      loadBooks({ append: false, scrollToShelf: false });
    });

    els.searchForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const q = els.searchInput.value.trim();
      if (!q) {
        selectCategory(state.activeCategory.id, true);
        return;
      }
      state.customQuery = q;
      state.activeSubTopic = null;
      els.wingKicker.textContent = 'CUSTOM ARCHIVE SEARCH';
      els.wingTitle.textContent = `Results for "${q}"`;
      els.wingDesc.textContent = 'Loading....';

      try {
        const url = new URL(window.location.href);
        url.searchParams.set('q', q);
        url.searchParams.delete('type');
        window.history.replaceState({}, '', url);
      } catch { /* ignore */ }

      renderCategoryCards();
      renderSubTopics();
      loadBooks({ append: false, scrollToShelf: true });
    });

    els.booksGrid.addEventListener('click', (e) => {
      const inspectBtn = e.target.closest('[data-inspect-id]');
      if (inspectBtn) {
        openBookModal(inspectBtn.dataset.inspectId);
        return;
      }
      const saveBtn = e.target.closest('.card-btn-save[data-book-id]');
      if (saveBtn) {
        const book = state.books.find((b) => b.id === saveBtn.dataset.bookId);
        toggleSaveBook(book);
      }
    });

    els.loadMoreBtn.addEventListener('click', () => {
      state.page += 1;
      loadBooks({ append: true, scrollToShelf: false });
    });

    els.modalSaveBtn.addEventListener('click', () => toggleSaveBook(state.modalBook));
    els.openDeskBtn.addEventListener('click', () => {
      renderDeskDrawer();
      openModal(els.deskModal);
    });
    els.clearDeskBtn.addEventListener('click', () => {
      state.savedBooks = [];
      persistSavedDesk();
      syncSaveButtonsUI();
      renderDeskDrawer();
    });
    els.savedDeskList.addEventListener('click', (e) => {
      const rmBtn = e.target.closest('[data-remove-desk]');
      if (!rmBtn) return;
      state.savedBooks = state.savedBooks.filter((b) => b.id !== rmBtn.dataset.removeDesk);
      persistSavedDesk();
      syncSaveButtonsUI();
      renderDeskDrawer();
    });

    document.addEventListener('click', (e) => {
      const closeTarget = e.target.closest('[data-close-modal]');
      if (closeTarget) {
        closeModal(document.getElementById(closeTarget.dataset.closeModal));
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeModal(els.liveModal);
        closeModal(els.deskModal);
      }
    });
  }

  function init() {
    updateDeskBadge();
    bindEvents();

    const params = new URLSearchParams(window.location.search);
    const typeParam = params.get('type');
    const queryParam = params.get('q');

    if (queryParam) {
      els.searchInput.value = queryParam;
      state.customQuery = queryParam;
      els.wingKicker.textContent = 'CUSTOM ARCHIVE SEARCH';
      els.wingTitle.textContent = `Results for "${queryParam}"`;
      els.wingDesc.textContent = 'Loading...';
      renderCategoryCards();
      renderSubTopics();
      loadBooks({ append: false, scrollToShelf: false });
      return;
    }

    const initialCat = BOOK_CATEGORIES.find((c) => c.id === typeParam) || BOOK_CATEGORIES[0];
    selectCategory(initialCat.id, false);
  }

  init();
})(window);
