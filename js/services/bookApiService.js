/* Open Library and Gutendex API client with progressive loading and per-source timeouts */
(function (global) {
  const ACSA = (global.ACSA = global.ACSA || {});

  const OPEN_LIBRARY_SEARCH = 'https://openlibrary.org/search.json';
  const GUTENDEX_BOOKS = 'https://gutendex.com/books/';

  const TONE_PALETTE = [
    'tone-indigo',
    'tone-oxblood',
    'tone-forest',
    'tone-walnut',
    'tone-amber',
    'tone-plum',
    'tone-slate',
    'tone-sepia'
  ];

  const responseCache = new Map();

  function pickTone(seedStr, index = 0) {
    let hash = index;
    for (let i = 0; i < seedStr.length; i += 1) {
      hash = (hash * 31 + seedStr.charCodeAt(i)) >>> 0;
    }
    return TONE_PALETTE[hash % TONE_PALETTE.length];
  }

  function cleanSubjectList(rawSubjects = []) {
    return rawSubjects
      .map((s) => String(s).replace(/--/g, ' · ').trim())
      .filter((s) => s.length > 1 && s.length < 36)
      .slice(0, 4);
  }

  async function fetchWithTimeout(url, timeoutMs, outerSignal) {
    const controller = new AbortController();
    let timedOut = false;

    const timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, timeoutMs);

    const onOuterAbort = () => controller.abort();
    if (outerSignal) {
      if (outerSignal.aborted) {
        clearTimeout(timer);
        const abortErr = new Error('Request aborted');
        abortErr.name = 'AbortError';
        throw abortErr;
      }
      outerSignal.addEventListener('abort', onOuterAbort, { once: true });
    }

    try {
      const res = await fetch(url, { signal: controller.signal });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      return await res.json();
    } catch (err) {
      if (timedOut) {
        const tErr = new Error('Timed out');
        tErr.name = 'TimeoutError';
        throw tErr;
      }
      throw err;
    } finally {
      clearTimeout(timer);
      if (outerSignal) {
        outerSignal.removeEventListener('abort', onOuterAbort);
      }
    }
  }

  async function fetchOpenLibrary(openLibraryParams, page = 1, limit = 12, outerSignal) {
    const params = new URLSearchParams({
      page: String(page),
      limit: String(limit),
      fields: 'key,title,author_name,first_publish_year,cover_i,subject,edition_count,ia,has_fulltext,public_scan_b'
    });

    if (openLibraryParams?.subject) {
      params.set('subject', openLibraryParams.subject);
    }
    if (openLibraryParams?.q) {
      params.set('q', openLibraryParams.q);
    }

    const url = `${OPEN_LIBRARY_SEARCH}?${params.toString()}`;
    const data = await fetchWithTimeout(url, 10000, outerSignal);
    const docs = Array.isArray(data.docs) ? data.docs : [];

    return {
      api: 'openlibrary',
      total: Number(data.numFound || docs.length),
      books: docs.map((doc, idx) => {
        const id = doc.key || `ol-${page}-${idx}`;
        const title = doc.title || 'Untitled Manuscript';
        const author = Array.isArray(doc.author_name) && doc.author_name.length
          ? doc.author_name.slice(0, 2).join(', ')
          : 'Archive Contributor';
        const year = doc.first_publish_year ? String(doc.first_publish_year) : 'Archival';
        const coverUrl = doc.cover_i
          ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-M.jpg`
          : null;
        const detailsUrl = doc.key ? `https://openlibrary.org${doc.key}` : 'https://openlibrary.org';
        const iaId = Array.isArray(doc.ia) && doc.ia.length ? doc.ia[0] : null;
        const readUrl = iaId ? `https://archive.org/details/${iaId}` : detailsUrl;

        return {
          id: `ol:${id}`,
          workKey: doc.key || '',
          iaId: iaId || '',
          publicScan: Boolean(doc.public_scan_b),
          title,
          author,
          year,
          source: 'Open Library',
          sourceKey: 'openlibrary',
          coverUrl,
          readUrl,
          detailsUrl,
          downloadUrl: iaId ? `https://archive.org/download/${iaId}` : null,
          subjects: cleanSubjectList(doc.subject || []),
          availability: doc.has_fulltext || iaId ? 'Full Text / Scan' : 'Catalog Record',
          isFullText: Boolean(doc.has_fulltext || iaId),
          editionCount: doc.edition_count || 1,
          summary: `Cataloged (${doc.edition_count || 1} edition${(doc.edition_count || 1) > 1 ? 's' : ''}) first recorded in ${year}.`,
          toneClass: pickTone(title, idx)
        };
      })
    };
  }

  async function fetchGutendex(query, page = 1, outerSignal) {
    const params = new URLSearchParams({
      search: query,
      page: String(page)
    });

    const url = `${GUTENDEX_BOOKS}?${params.toString()}`;
    const data = await fetchWithTimeout(url, 4500, outerSignal);
    const results = Array.isArray(data.results) ? data.results.slice(0, 8) : [];

    return {
      api: 'gutendex',
      total: Number(data.count || results.length),
      books: results.map((item, idx) => {
        const formats = item.formats || {};
        const title = item.title || 'Untitled';
        const authorObj = Array.isArray(item.authors) && item.authors.length ? item.authors[0] : null;
        const author = authorObj
          ? authorObj.name.replace(/,\s*/g, ' ').trim()
          : 'Public Domain Author';
        const birth = authorObj?.birth_year;
        const death = authorObj?.death_year;
        const year = death ? `c. ${death}` : (birth ? `b. ${birth}` : 'Classic');
        const coverUrl = formats['image/jpeg'] || null;
        const readUrl =
          formats['text/html'] ||
          formats['text/html; charset=utf-8'] ||
          formats['text/plain; charset=utf-8'] ||
          `https://www.gutenberg.org/ebooks/${item.id}`;
        const downloadUrl = formats['application/epub+zip'] || formats['text/plain; charset=utf-8'] || null;
        const detailsUrl = `https://www.gutenberg.org/ebooks/${item.id}`;
        const summary = Array.isArray(item.summaries) && item.summaries.length
          ? item.summaries[0]
          : `Public-domain (${(item.download_count || 0).toLocaleString()} downloads) available for instant reading.`;

        return {
          id: `gx:${item.id}`,
          title,
          author,
          year,
          source: 'Gutendex',
          sourceKey: 'gutendex',
          coverUrl,
          readUrl,
          detailsUrl,
          downloadUrl,
          subjects: cleanSubjectList(item.subjects || item.bookshelves || []),
          availability: 'Free Full Text',
          isFullText: true,
          downloadCount: item.download_count || 0,
          summary,
          toneClass: pickTone(title, idx + 3)
        };
      })
    };
  }

  function interleaveBooks(olBooks, gxBooks) {
    const merged = [];
    const maxLen = Math.max(olBooks.length, gxBooks.length);
    for (let i = 0; i < maxLen; i += 1) {
      if (i < olBooks.length) merged.push(olBooks[i]);
      if (i < gxBooks.length) merged.push(gxBooks[i]);
    }
    return merged;
  }

  function buildPayload(source, olResult, gxResult, warnings, pendingApis) {
    const olBooks = olResult ? olResult.books : [];
    const gxBooks = gxResult ? gxResult.books : [];
    const books = source === 'openlibrary'
      ? olBooks
      : source === 'gutendex'
        ? gxBooks
        : interleaveBooks(olBooks, gxBooks);

    return {
      books,
      counts: {
        openlibrary: olResult ? olResult.total : null,
        gutendex: gxResult ? gxResult.total : null
      },
      warnings,
      pendingApis
    };
  }

  /**
   * Fetches Open Library + Gutendex progressively so fast results render immediately.
   */
  ACSA.fetchCollectionBooks = async function fetchCollectionBooks({
    openLibraryParams,
    gutendexQuery,
    source = 'all',
    page = 1,
    signal,
    onUpdate
  }) {
    const paramKey = JSON.stringify(openLibraryParams || {});
    const cacheKey = `${source}|${page}|${paramKey}|${gutendexQuery}`;
    if (responseCache.has(cacheKey)) {
      const cached = responseCache.get(cacheKey);
      if (onUpdate) onUpdate(cached);
      return cached;
    }

    let olResult = null;
    let gxResult = null;
    const warnings = [];
    const pendingApis = new Set();

    const promises = [];

    if (source === 'all' || source === 'openlibrary') {
      pendingApis.add('openlibrary');
      promises.push(
        fetchOpenLibrary(openLibraryParams, page, source === 'openlibrary' ? 16 : 12, signal)
          .then((res) => {
            olResult = res;
          })
          .catch((err) => {
            if (err.name === 'AbortError') throw err;
            warnings.push(`Open Library (${err.message})`);
          })
          .finally(() => {
            pendingApis.delete('openlibrary');
            if (onUpdate && !signal?.aborted) {
              onUpdate(buildPayload(source, olResult, gxResult, [...warnings], new Set(pendingApis)));
            }
          })
      );
    }

    if (source === 'all' || source === 'gutendex') {
      pendingApis.add('gutendex');
      const gxQ = gutendexQuery || openLibraryParams?.q || openLibraryParams?.subject || '';
      promises.push(
        fetchGutendex(gxQ, page, signal)
          .then((res) => {
            gxResult = res;
          })
          .catch((err) => {
            if (err.name === 'AbortError') throw err;
            warnings.push(`Gutendex (${err.message})`);
          })
          .finally(() => {
            pendingApis.delete('gutendex');
            if (onUpdate && !signal?.aborted) {
              onUpdate(buildPayload(source, olResult, gxResult, [...warnings], new Set(pendingApis)));
            }
          })
      );
    }

    await Promise.all(promises);

    if (signal?.aborted) {
      const err = new Error('Request aborted');
      err.name = 'AbortError';
      throw err;
    }

    const finalPayload = buildPayload(source, olResult, gxResult, warnings, new Set());
    if (finalPayload.books.length > 0 && warnings.length === 0) {
      responseCache.set(cacheKey, finalPayload);
    }
    return finalPayload;
  };
})(window);
