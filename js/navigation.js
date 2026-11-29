/* Global navigation, entry loader, smooth scroll, and scroll indicator */
(function (global) {
  const STORAGE_LAMP_KEY = 'acsa_credil_candlelight_v1';
  const STORAGE_DESK_KEY = 'acsa_credil_reading_desk_v1';
  const SESSION_ENTERED_KEY = 'acsa_credil_site_loaded_v1';

  // Entry loader overlay
  function setupSiteEntryLoader() {
    const overlay = document.getElementById('site-loader-overlay');
    if (!overlay) {
      return;
    }

    const params = new URLSearchParams(window.location.search);
    const alreadyEntered = (() => {
      try {
        return (
          sessionStorage.getItem(SESSION_ENTERED_KEY) === '1' ||
          params.get('entered') === '1' ||
          Boolean(window.location.hash)
        );
      } catch {
        return Boolean(window.location.hash);
      }
    })();

    if (alreadyEntered) {
      overlay.remove();
      return;
    }

    document.documentElement.classList.add('is-loading-archive');
    const frame = overlay.querySelector('iframe');
    if (frame && (!frame.getAttribute('src') || frame.getAttribute('src') === 'about:blank')) {
      frame.setAttribute('src', 'loader.html?embed=1');
    }

    const startTime = performance.now();
    const MIN_VISIBLE_MS = 5500;
    let animStartTime = null;
    let dismissed = false;

    const markAnimStarted = () => {
      if (animStartTime === null) {
        animStartTime = performance.now();
      }
    };

    if (frame) {
      try {
        const doc = frame.contentDocument;
        if (doc && doc.readyState === 'complete' && frame.contentWindow?.location?.href !== 'about:blank') {
          markAnimStarted();
        }
      } catch { /* ignore cross-origin access */ }
      frame.addEventListener('load', markAnimStarted, { once: true });
      setTimeout(markAnimStarted, 1500);
    } else {
      markAnimStarted();
    }

    function dismissLoader() {
      if (dismissed) return;
      dismissed = true;
      const refStart = animStartTime !== null ? animStartTime : startTime;
      const visibleElapsed = performance.now() - refStart;
      const remaining = Math.max(0, MIN_VISIBLE_MS - visibleElapsed);

      setTimeout(() => {
        try {
          sessionStorage.setItem(SESSION_ENTERED_KEY, '1');
        } catch { /* ignore */ }
        overlay.classList.add('is-fading-out');
        document.documentElement.classList.remove('is-loading-archive');
        setTimeout(() => {
          overlay.remove();
        }, 650);
      }, remaining);
    }

    function waitForContentAndDismiss() {
      const fontsReady = document.fonts && document.fonts.ready
        ? document.fonts.ready.catch(() => { })
        : Promise.resolve();
      fontsReady.then(dismissLoader);
    }

    if (document.readyState === 'complete') {
      waitForContentAndDismiss();
    } else {
      window.addEventListener('load', waitForContentAndDismiss, { once: true });
      // Safety fallback in case a third-party font or asset stalls
      setTimeout(dismissLoader, 9000);
    }
  }

  // Smooth scrolling with sticky header offset
  function getHeaderOffset() {
    const header = document.querySelector('.site-header');
    return header ? header.getBoundingClientRect().height + 24 : 96;
  }

  function scrollToElement(el) {
    if (!el) return;
    const y = Math.max(0, el.getBoundingClientRect().top + window.scrollY - getHeaderOffset());
    const reduced = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: y, behavior: reduced ? 'auto' : 'smooth' });
  }

  // Navbar active link tracking
  function setActiveNavByHref(targetHashOrPath) {
    const links = Array.from(document.querySelectorAll('.nav-links .nav-link'));
    if (!links.length) return;

    links.forEach((link) => {
      const href = link.getAttribute('href') || '';
      const isMatch = href === targetHashOrPath || href.endsWith(targetHashOrPath);
      link.classList.toggle('is-active', isMatch);
    });
  }

  function setupHomeNavSpy() {
    const navLinks = Array.from(document.querySelectorAll('.nav-links .nav-link'));
    if (!navLinks.length) return;

    // Collect in-page sections referenced by navbar hash links (#home, #about-archive, #features, #team)
    const sectionEntries = navLinks
      .map((link) => {
        const href = link.getAttribute('href') || '';
        if (!href.startsWith('#')) return null;
        const section = document.querySelector(href);
        return section ? { id: href, link, section } : null;
      })
      .filter(Boolean);

    if (!sectionEntries.length) return;

    let lockSpyUntil = 0;
    let cachedHeaderOffset = getHeaderOffset();
    let cachedDocBottomThreshold = document.documentElement.scrollHeight - 40;

    function refreshSectionOffsets() {
      cachedHeaderOffset = getHeaderOffset();
      cachedDocBottomThreshold = document.documentElement.scrollHeight - 40;
      for (const entry of sectionEntries) {
        entry.top = entry.section.offsetTop;
      }
    }

    refreshSectionOffsets();
    window.addEventListener('load', refreshSectionOffsets, { passive: true });
    window.addEventListener('resize', () => {
      requestAnimationFrame(refreshSectionOffsets);
    }, { passive: true });

    function updateActiveFromScroll() {
      if (performance.now() < lockSpyUntil) return;

      const scrollPos = window.scrollY + cachedHeaderOffset + 80;
      const docBottom = window.scrollY + window.innerHeight >= cachedDocBottomThreshold;

      if (docBottom) {
        const last = sectionEntries[sectionEntries.length - 1];
        setActiveNavByHref(last.id);
        return;
      }

      let current = sectionEntries[0];
      for (const entry of sectionEntries) {
        if ((entry.top || 0) <= scrollPos) {
          current = entry;
        }
      }
      setActiveNavByHref(current.id);
    }

    // Intercept same-page anchor links cleanly
    document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
      const href = anchor.getAttribute('href');
      if (!href || href === '#' || href === '#folio-modal' || href === '#reading-desk-drawer') return;
      const target = document.querySelector(href);
      if (!target) return;

      anchor.addEventListener('click', (e) => {
        e.preventDefault();
        // Close mobile drawer if open
        const mobileToggle = document.getElementById('nav-drawer-toggle');
        if (mobileToggle) mobileToggle.checked = false;

        if (sectionEntries.some((s) => s.id === href)) {
          lockSpyUntil = performance.now() + 750;
          setActiveNavByHref(href);
        }

        try {
          history.replaceState(null, '', href);
        } catch { /* ignore */ }

        scrollToElement(target, 700);
      });
    });

    // Sync active state on initial load if landed via hash (e.g., home.html#about-archive or home.html#team)
    if (window.location.hash) {
      const initialTarget = document.querySelector(window.location.hash);
      if (initialTarget) {
        if (sectionEntries.some((s) => s.id === window.location.hash)) {
          lockSpyUntil = performance.now() + 850;
          setActiveNavByHref(window.location.hash);
        }
        setTimeout(() => scrollToElement(initialTarget, 520), 60);
      }
    } else {
      updateActiveFromScroll();
    }

    let ticking = false;
    window.addEventListener('scroll', () => {
      if (!ticking) {
        requestAnimationFrame(() => {
          updateActiveFromScroll();
          ticking = false;
        });
        ticking = true;
      }
    }, { passive: true });

    window.addEventListener('hashchange', () => {
      if (window.location.hash && sectionEntries.some((s) => s.id === window.location.hash)) {
        setActiveNavByHref(window.location.hash);
      }
    });
  }

  // Section reveal on scroll
  function setupScrollReveals() {
    const targets = document.querySelectorAll(
      'main > section:not(.hero-section), .wing-card, .feature-card, .curator-card'
    );
    if (!targets.length || !('IntersectionObserver' in global)) return;

    targets.forEach((el) => el.classList.add('reveal-on-scroll'));

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-revealed');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -40px 0px' }
    );

    targets.forEach((el) => observer.observe(el));
  }

  // Candlelight toggle & reading desk persistence
  function escapeHtml(value) {
    return String(value)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#39;');
  }

  function loadSavedBooks() {
    try {
      const parsed = JSON.parse(localStorage.getItem(STORAGE_DESK_KEY) || '[]');
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveBooksList(list) {
    try {
      localStorage.setItem(STORAGE_DESK_KEY, JSON.stringify(list));
    } catch { /* ignore */ }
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

  function renderHomeDesk() {
    const saved = loadSavedBooks();
    const badge = document.getElementById('home-desk-count') || document.querySelector('.desk-pill .desk-count');
    if (badge) {
      badge.textContent = String(saved.length).padStart(2, '0');
    }

    const listEl = document.getElementById('home-saved-desk-list');
    const emptyMsg = document.getElementById('home-desk-empty-msg');
    const clearBtn = document.getElementById('home-clear-desk-btn');
    if (!listEl || !emptyMsg) return;

    emptyMsg.classList.toggle('is-hidden', saved.length > 0);
    if (clearBtn) clearBtn.classList.toggle('is-hidden', saved.length === 0);

    listEl.innerHTML = saved
      .map((b) => `
        <li>
          <div class="desk-item-info">
            <strong>${escapeHtml(b.title)}</strong>
            <span>${escapeHtml(b.author || 'Archive Contributor')} &bull; ${escapeHtml(b.source || 'Open Library')}</span>
          </div>
          <div class="desk-item-actions">
            <a href="${escapeHtml(buildReaderUrl(b))}" class="desk-mini-btn">Read</a>
            <button type="button" class="desk-mini-btn" data-home-remove-desk="${escapeHtml(b.id)}" aria-label="Remove book">&times;</button>
          </div>
        </li>
      `)
      .join('');
  }

  function openHomeModal(modalEl) {
    if (!modalEl) return;
    modalEl.hidden = false;
    requestAnimationFrame(() => modalEl.classList.add('is-open'));
  }

  function closeHomeModal(modalEl) {
    if (!modalEl) return;
    modalEl.classList.remove('is-open');
    if (window.location.hash === `#${modalEl.id}`) {
      try {
        history.replaceState(null, '', window.location.pathname + window.location.search);
      } catch { /* ignore */ }
    }
    setTimeout(() => {
      modalEl.hidden = true;
    }, 250);
  }

  function setupHomeModalsAndDesk() {
    const openDeskBtn = document.getElementById('home-open-desk-btn');
    const deskModal = document.getElementById('reading-desk-drawer');
    const folioModal = document.getElementById('folio-modal');
    const listEl = document.getElementById('home-saved-desk-list');
    const clearBtn = document.getElementById('home-clear-desk-btn');

    renderHomeDesk();

    if (openDeskBtn && deskModal) {
      openDeskBtn.addEventListener('click', () => {
        renderHomeDesk();
        openHomeModal(deskModal);
      });
    }

    // Also support clicking links to #reading-desk-drawer (e.g. footer) or #folio-modal
    document.querySelectorAll('a[href="#reading-desk-drawer"]').forEach((a) => {
      a.addEventListener('click', (e) => {
        e.preventDefault();
        renderHomeDesk();
        openHomeModal(deskModal);
      });
    });

    document.querySelectorAll('a[href="#folio-modal"]').forEach((a) => {
      a.addEventListener('click', (e) => {
        e.preventDefault();
        openHomeModal(folioModal);
      });
    });

    // Save/unsave heart buttons on home.html's curated shelf cards
    document.querySelectorAll('.book-card .card-btn-save').forEach((btn, idx) => {
      const card = btn.closest('.book-card');
      const title = card?.querySelector('.book-title')?.textContent?.trim() || `Folio ${idx + 1}`;
      const author = card?.querySelector('.book-author')?.textContent?.split('•')[0]?.trim() || 'Archive Author';
      const source = card?.dataset?.source || 'Open Library';
      const bookId = `home:${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;

      const syncCardHeart = () => {
        const isSaved = loadSavedBooks().some((b) => b.id === bookId);
        btn.classList.toggle('is-saved', isSaved);
        btn.innerHTML = isSaved ? '&#9829;' : '&#9825;';
      };
      syncCardHeart();

      btn.addEventListener('click', () => {
        const current = loadSavedBooks();
        const exists = current.some((b) => b.id === bookId);
        const updated = exists
          ? current.filter((b) => b.id !== bookId)
          : [{ id: bookId, title, author, source, workKey: '', iaId: '', publicScan: false }, ...current];
        saveBooksList(updated);
        syncCardHeart();
        renderHomeDesk();
      });
    });

    if (listEl) {
      listEl.addEventListener('click', (e) => {
        const rmBtn = e.target.closest('[data-home-remove-desk]');
        if (!rmBtn) return;
        const targetId = rmBtn.dataset.homeRemoveDesk;
        const updated = loadSavedBooks().filter((b) => b.id !== targetId);
        saveBooksList(updated);
        renderHomeDesk();
      });
    }

    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        saveBooksList([]);
        renderHomeDesk();
      });
    }

    document.addEventListener('click', (e) => {
      const closeBtn = e.target.closest('[data-close-home-modal]');
      if (closeBtn) {
        closeHomeModal(document.getElementById(closeBtn.dataset.closeHomeModal));
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeHomeModal(deskModal);
        closeHomeModal(folioModal);
      }
    });

    // Keep badge synced if modified in another tab
    window.addEventListener('storage', (e) => {
      if (e.key === STORAGE_DESK_KEY) renderHomeDesk();
    });
  }

  function syncLampAndDesk() {
    const lampToggle = document.getElementById('lamp-toggle');
    if (lampToggle && !lampToggle.dataset.navBound) {
      lampToggle.dataset.navBound = '1';
      try {
        lampToggle.checked = localStorage.getItem(STORAGE_LAMP_KEY) === 'dark';
      } catch { /* ignore */ }
      lampToggle.addEventListener('change', () => {
        try {
          localStorage.setItem(STORAGE_LAMP_KEY, lampToggle.checked ? 'dark' : 'light');
        } catch { /* ignore */ }
      });
    }
  }

  // Scroll progress bar, section rail, and floating position pill
  function setupScrollIdentifier() {
    const shell = document.querySelector('.archive-shell');
    if (!shell || shell.classList.contains('reader-shell')) return;

    const candidates = [
      { selector: '#home', label: 'I. Reading Desk' },
      { selector: '#featured-book', label: 'II. Open Manuscript' },
      { selector: '#library', label: 'III. Living Shelves' },
      { selector: '#about-archive', label: 'IV. About Archive' },
      { selector: '#features', label: 'V. Features' },
      { selector: '#team', label: 'VI. Our Team' },
      { selector: '.collection-hero', label: 'I. Catalog Search' },
      { selector: '.wings-directory-section', label: 'II. Book Wings' },
      { selector: '#books-shelf-section', label: 'III. Live Shelf', dynamicTitleId: 'active-wing-title' }
    ];

    const sections = candidates
      .map((item) => {
        const el = document.querySelector(item.selector);
        return el ? { ...item, el, top: 0 } : null;
      })
      .filter(Boolean);

    if (!sections.length) return;

    // Top progress bar
    const progressTrack = document.createElement('div');
    progressTrack.className = 'scroll-progress-track';
    progressTrack.setAttribute('aria-hidden', 'true');
    const progressFill = document.createElement('div');
    progressFill.className = 'scroll-progress-fill';
    progressTrack.appendChild(progressFill);
    shell.appendChild(progressTrack);

    // Right-edge section dots
    const rail = document.createElement('nav');
    rail.className = 'scroll-rail';
    rail.setAttribute('aria-label', 'Page Section Scroll Indicator');

    const railButtons = sections.map((sec, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'scroll-rail-btn';
      btn.setAttribute('aria-label', `Jump to ${sec.label}`);
      btn.innerHTML = `
        <span class="scroll-rail-tooltip">${escapeHtml(sec.label)}</span>
        <span class="scroll-rail-dot" aria-hidden="true"></span>
      `;
      btn.addEventListener('click', () => {
        if (idx === 0) {
          const reduced = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
          window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
        } else {
          scrollToElement(sec.el);
        }
      });
      rail.appendChild(btn);
      return btn;
    });
    shell.appendChild(rail);

    // Floating scroll percentage badge
    const radius = 13.5;
    const circumference = 2 * Math.PI * radius;
    const pill = document.createElement('aside');
    pill.className = 'scroll-indicator-pill';
    pill.setAttribute('aria-label', 'Scroll percentage indicator');
    pill.innerHTML = `
      <div class="scroll-ring-wrap">
        <svg viewBox="0 0 34 34" class="scroll-ring-svg" aria-hidden="true">
          <circle cx="17" cy="17" r="${radius}" class="scroll-ring-track"></circle>
          <circle cx="17" cy="17" r="${radius}" class="scroll-ring-progress"
            stroke-dasharray="${circumference.toFixed(2)}"
            stroke-dashoffset="${circumference.toFixed(2)}"></circle>
        </svg>
        <span class="scroll-pct-value">0%</span>
      </div>
    `;
    shell.appendChild(pill);

    const ringProgress = pill.querySelector('.scroll-ring-progress');
    const pctEl = pill.querySelector('.scroll-pct-value');

    let maxScroll = 1;
    let headerOffset = getHeaderOffset();

    function refreshMetrics() {
      headerOffset = getHeaderOffset();
      maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      for (const sec of sections) {
        sec.top = sec.el.offsetTop;
      }
    }

    function updateScrollUI() {
      const y = window.scrollY || window.pageYOffset;
      const ratio = Math.min(1, Math.max(0, y / maxScroll));
      const pct = Math.round(ratio * 100);

      progressFill.style.transform = `scaleX(${ratio.toFixed(4)})`;
      ringProgress.style.strokeDashoffset = (circumference * (1 - ratio)).toFixed(2);
      pctEl.textContent = `${pct}%`;

      const probe = y + headerOffset + 120;
      let activeIdx = 0;
      if (y + window.innerHeight >= document.documentElement.scrollHeight - 40) {
        activeIdx = sections.length - 1;
      } else {
        for (let i = 0; i < sections.length; i++) {
          if (sections[i].top <= probe) {
            activeIdx = i;
          }
        }
      }

      railButtons.forEach((btn, idx) => {
        const isActive = idx === activeIdx;
        btn.classList.toggle('is-active', isActive);
        if (isActive) {
          btn.setAttribute('aria-current', 'true');
        } else {
          btn.removeAttribute('aria-current');
        }
      });
    }

    refreshMetrics();
    updateScrollUI();

    let scrollTicking = false;
    window.addEventListener('scroll', () => {
      if (!scrollTicking) {
        requestAnimationFrame(() => {
          updateScrollUI();
          scrollTicking = false;
        });
        scrollTicking = true;
      }
    }, { passive: true });

    let resizeTicking = false;
    const scheduleRefresh = () => {
      if (!resizeTicking) {
        requestAnimationFrame(() => {
          refreshMetrics();
          updateScrollUI();
          resizeTicking = false;
        });
        resizeTicking = true;
      }
    };

    window.addEventListener('load', scheduleRefresh, { passive: true });
    window.addEventListener('resize', scheduleRefresh, { passive: true });

    // Re-measure when live library shelves or active wing title update dynamically
    const shelfGrid = document.getElementById('collection-books-grid');
    if (shelfGrid && 'MutationObserver' in global) {
      new MutationObserver(scheduleRefresh).observe(shelfGrid, { childList: true });
    }
    const wingTitle = document.getElementById('active-wing-title');
    if (wingTitle && 'MutationObserver' in global) {
      new MutationObserver(scheduleRefresh).observe(wingTitle, { childList: true, characterData: true, subtree: true });
    }
  }

  // Close mobile nav on link click
  function setupMobileNavAutoClose() {
    const toggle = document.getElementById('nav-drawer-toggle');
    if (!toggle) return;
    document.querySelectorAll('.nav-links a').forEach((link) => {
      link.addEventListener('click', () => {
        toggle.checked = false;
      });
    });
  }

  setupSiteEntryLoader();
  document.addEventListener('DOMContentLoaded', () => {
    syncLampAndDesk();
    setupHomeModalsAndDesk();
    setupHomeNavSpy();
    setupScrollReveals();
    setupScrollIdentifier();
    setupMobileNavAutoClose();
  });
})(window);
