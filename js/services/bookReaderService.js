/* Book reader text loader (Open Library, Internet Archive OCR, Wikisource, and built-in texts) */
(function (global) {
  const ACSA = (global.ACSA = global.ACSA || {});

  const BUILTIN_READER_BOOKS = [
    {
      id: 'builtin:frankenstein',
      title: 'Frankenstein; or, The Modern Prometheus',
      author: 'Mary Wollstonecraft Shelley',
      year: '1818',
      source: 'Public Domain Folio',
      workKey: '/works/OL450063W',
      iaId: 'frankensteinormo00shel_8',
      publicScan: true,
      wikisourceTitle: 'Frankenstein, or the Modern Prometheus (1818)',
      fallbackText: `Letter 1 — To Mrs. Saville, England.

St. Petersburgh, Dec. 11th, 17—

You will rejoice to hear that no disaster has accompanied the commencement of an enterprise which you have regarded with such evil forebodings. I arrived here yesterday, and my first task is to assure my dear sister of my welfare and increasing confidence in the success of my undertaking.

I am already far north of London, and as I walk in the streets of Petersburgh, I feel a cold northern breeze play upon my cheeks, which braces my nerves and fills me with delight. Do you understand this feeling? This breeze, which has travelled from the regions towards which I am advancing, gives me a foretaste of those icy climes. Inspirited by this wind of promise, my daydreams become more fervent and vivid.

I try in vain to be persuaded that the pole is the seat of frost and desolation; it ever presents itself to my imagination as the region of beauty and delight. There, Margaret, the sun is forever visible, its broad disk just skirting the horizon and diffusing a perpetual splendour. There—for with your leave, my sister, I will put some trust in preceding navigators—there snow and frost are banished; and, sailing over a calm sea, we may be wafted to a land surpassing in wonders and in beauty every region hitherto discovered on the habitable globe.

What may not be expected in a country of eternal light? I may there discover the wondrous power which attracts the needle and may regulate a thousand celestial observations that require only this voyage to render their seeming eccentricities consistent forever. I shall satiate my ardent curiosity with the sight of a part of the world never before visited, and may tread a land never before imprinted by the foot of man.

These are my enticements, and they are sufficient to conquer all fear of danger or death and to induce me to commence this laborious voyage with the joy a child feels when he embarks in a little boat, with his holiday mates, on an expedition of discovery up his native river.`
    },
    {
      id: 'builtin:meditations',
      title: 'Meditations',
      author: 'Marcus Aurelius',
      year: '180 CE',
      source: 'Stoic Archive',
      workKey: '/works/OL55436W',
      iaId: 'meditationsofmar00marc',
      publicScan: true,
      wikisourceTitle: 'The Meditations of the Emperor Marcus Antoninus',
      fallbackText: `Book I — Debts & Lessons

From my grandfather Verus I learned good morals and the government of my temper.
From the reputation and remembrance of my father, modesty and a manly character.
From my mother, piety and beneficence, and abstinence, not only from evil deeds, but even from evil thoughts; and further, simplicity in my way of living, far removed from the habits of the rich.

From my tutor, to be neither of the green nor of the blue party at the games in the Circus, nor a partizan either of the Parmularius or the Scutarius at the gladiators' fights; from him too I learned endurance of labour, and to want little, and to work with my own hands, and not to meddle with other people's affairs, and not to be ready to listen to slander.

Book II — On the River Gran, Among the Quadi

Begin the morning by saying to thyself, I shall meet with the busy-body, the ungrateful, arrogant, deceitful, envious, unsocial. All these things happen to them by reason of their ignorance of what is good and evil. But I who have seen the nature of the good that it is beautiful, and of the bad that it is ugly, and the nature of him who does wrong, that it is akin to me, not only of the same blood or seed, but that it participates in the same intelligence and the same portion of the divinity, I can neither be injured by any of them, for no one can fix on me what is ugly, nor can I be angry with my kinsman, nor hate him.

For we are made for co-operation, like feet, like hands, like rows of the upper and lower teeth. To act against one another then is contrary to nature; and it is acting against one another to be vexed and to turn away.

Do not waste the remainder of thy life in thoughts about others, when thou dost not make thy thought refer to some object of common utility. For thou losest the opportunity of doing something else when thou hast such thoughts as these.`
    },
    {
      id: 'builtin:holmes',
      title: 'The Adventures of Sherlock Holmes',
      author: 'Arthur Conan Doyle',
      year: '1892',
      source: 'Mystery Wing',
      workKey: '/works/OL262421W',
      iaId: 'adventuresofsher00doylrich',
      publicScan: true,
      wikisourceTitle: 'The Adventures of Sherlock Holmes/A Scandal in Bohemia',
      fallbackText: `Adventure I — A Scandal in Bohemia

To Sherlock Holmes she is always THE woman. I have seldom heard him mention her under any other name. In his eyes she eclipses and predominates the whole of her sex. It was not that he felt any emotion akin to love for Irene Adler. All emotions, and that one particularly, were abhorrent to his cold, precise but admirably balanced mind.

He was, I take it, the most perfect reasoning and observing machine that the world has seen, but as a lover he would have placed himself in a false position. He never spoke of the softer passions, save with a gibe and a sneer. They were admirable things for the observer—excellent for drawing the veil from men's motives and actions. But for the trained reasoner to admit such intrusions into his own delicate and finely adjusted temperament was to introduce a distracting factor which might throw a doubt upon all his mental results.

I had seen little of Holmes lately. My marriage had drifted us away from each other. My own complete happiness, and the home-centred interests which rise up around the man who first finds himself master of his own establishment, were sufficient to absorb all my attention, while Holmes, who loathed every form of society with his whole Bohemian soul, remained in our lodgings in Baker Street, buried among his old books, and alternating from week to week between cocaine and ambition.

One night—it was on the twentieth of March, 1888—I was returning from a journey to a patient (for I had now returned to civil practice), when my way led me through Baker Street. As I passed the well-remembered door, which must always be associated in my mind with my wooing, and with the dark incidents of the Study in Scarlet, I was seized with a keen desire to see Holmes again, and to know how he was employing his extraordinary powers.`
    },
    {
      id: 'builtin:cyber-primer',
      title: 'The Cipher & Network Defense Handbook',
      author: 'ACSA Curated Tech Folio',
      year: '2026',
      source: 'Learning Wing',
      workKey: '',
      iaId: '',
      publicScan: true,
      fallbackText: `Chapter I — Foundations of Cryptographic Thinking

Every secure system begins with a clear threat model: understanding who might observe, intercept, or alter messages across an untrusted channel, and what mathematical guarantees protect confidentiality, integrity, and authenticity.

Classical substitution and transposition ciphers—from Caesar shifts to Vigenère polyalphabetic tables—teach the first golden rule of security engineering: obscurity is not strength. Whenever an attacker knows the algorithm, security must rest entirely on the secrecy and entropy of the key (Kerckhoffs's Principle).

Chapter II — Symmetric & Asymmetric Primitives

Modern authenticated encryption pairs stream or block ciphers such as AES-GCM or ChaCha20-Poly1305 with integrity tags so tampering is detected before plaintext is ever trusted. Public-key cryptography solves the key-distribution problem across open networks: Diffie-Hellman key exchange allows two strangers to derive a shared secret over a watched wire, while digital signatures prove authorship without revealing the signing key.

Chapter III — Ethical Reconnaissance & Defensive Mindset

Ethical security practitioners audit systems with explicit written authorization. Methodology matters: map attack surfaces systematically, inspect input boundaries for injection and deserialization flaws, enforce least-privilege permissions, and verify TLS certificate chains and HTTP security headers before any code ships to production.`
    }
  ];

  ACSA.BUILTIN_READER_BOOKS = BUILTIN_READER_BOOKS;

  async function fetchWithTimeout(url, timeoutMs = 6000) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, { signal: controller.signal });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res;
    } finally {
      clearTimeout(timer);
    }
  }

  async function fetchOpenLibraryWork(workKey) {
    if (!workKey || !workKey.startsWith('/works/')) return null;
    try {
      const res = await fetchWithTimeout(`https://openlibrary.org${workKey}.json`, 6500);
      const data = await res.json();
      let description = '';
      if (typeof data.description === 'string') {
        description = data.description;
      } else if (data.description && typeof data.description.value === 'string') {
        description = data.description.value;
      }

      const excerpts = Array.isArray(data.excerpts)
        ? data.excerpts.map((e) => e.excerpt).filter(Boolean)
        : [];

      return {
        description: description.trim(),
        subjects: Array.isArray(data.subjects) ? data.subjects.slice(0, 8) : [],
        excerpts,
        firstSentence: typeof data.first_sentence === 'string'
          ? data.first_sentence
          : (data.first_sentence?.value || '')
      };
    } catch {
      return null;
    }
  }

  async function fetchWikisourceText(titleQuery) {
    if (!titleQuery) return null;
    try {
      const searchUrl = `https://en.wikisource.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(titleQuery)}&srlimit=3&format=json&origin=*`;
      const sRes = await fetchWithTimeout(searchUrl, 6000);
      const sData = await sRes.json();
      const firstHit = sData?.query?.search?.[0];
      if (!firstHit) return null;

      const pageTitle = firstHit.title;
      const extractUrl = `https://en.wikisource.org/w/api.php?action=query&prop=extracts&explaintext=1&exchars=14000&titles=${encodeURIComponent(pageTitle)}&format=json&origin=*`;
      const eRes = await fetchWithTimeout(extractUrl, 6500);
      const eData = await eRes.json();
      const pages = eData?.query?.pages || {};
      const pageObj = Object.values(pages)[0];
      const text = pageObj?.extract?.trim();
      if (!text || text.length < 650) return null;

      return {
        pageTitle,
        text,
        sourceUrl: `https://en.wikisource.org/wiki/${encodeURIComponent(pageTitle.replace(/\s+/g, '_'))}`
      };
    } catch {
      return null;
    }
  }

  async function fetchInternetArchiveText(iaId) {
    if (!iaId) return null;
    try {
      const url = `https://archive.org/download/${encodeURIComponent(iaId)}/${encodeURIComponent(iaId)}_djvu.txt`;
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 3000);
      const res = await fetch(url, {
        signal: controller.signal,
        headers: { Range: 'bytes=0-32000' }
      });
      clearTimeout(timer);
      if (!res.ok) return null;
      const raw = await res.text();
      const cleaned = raw
        .replace(/\r\n/g, '\n')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
      if (cleaned.length < 220) return null;
      return cleaned;
    } catch {
      return null;
    }
  }

  /**
   * Splits a long text string into comfortable, balanced page chunks for two-page spread reading.
   */
  ACSA.paginateBookText = function paginateBookText(fullText, charsPerPage = 950) {
    const paragraphs = String(fullText || '')
      .replace(/\r\n/g, '\n')
      .split(/\n{2,}/)
      .map((p) => p.trim())
      .filter(Boolean);

    const pages = [];
    let current = [];
    let currentLen = 0;

    for (const para of paragraphs) {
      if (currentLen + para.length > charsPerPage && current.length > 0) {
        pages.push(current.join('\n\n'));
        current = [para];
        currentLen = para.length;
      } else {
        current.push(para);
        currentLen += para.length + 2;
      }
    }
    if (current.length > 0) {
      pages.push(current.join('\n\n'));
    }

    return pages.length > 0 ? pages : ['No readable text could be loaded for this folio.'];
  };

  /**
   * Resolves readable pages and metadata for any book passed to reader.html.
   */
  ACSA.loadReadableBook = async function loadReadableBook(bookParams) {
    const builtin = BUILTIN_READER_BOOKS.find(
      (b) => b.id === bookParams.id ||
        (bookParams.title && b.title.toLowerCase() === bookParams.title.toLowerCase())
    );

    const title = bookParams.title || builtin?.title || 'Untitled Manuscript';
    const author = bookParams.author || builtin?.author || 'Archive Contributor';
    const workKey = bookParams.workKey || builtin?.workKey || '';
    const iaId = bookParams.iaId || builtin?.iaId || '';
    const publicScan = bookParams.publicScan === true || bookParams.publicScan === 'true' || Boolean(builtin?.publicScan);

    const [workInfo, iaText, wikiInfo] = await Promise.all([
      fetchOpenLibraryWork(workKey),
      (!builtin?.fallbackText && publicScan && iaId) ? fetchInternetArchiveText(iaId) : Promise.resolve(null),
      builtin?.fallbackText ? Promise.resolve(null) : fetchWikisourceText(builtin?.wikisourceTitle || title)
    ]);

    let fullText = '';
    let contentKind = 'Study Dossier';

    if (iaText && iaText.length > 350) {
      fullText = iaText;
      contentKind = 'Internet Archive Full Text (OCR)';
    } else if (wikiInfo?.text) {
      fullText = wikiInfo.text;
      contentKind = 'Wikisource Public-Domain Text';
    } else if (builtin?.fallbackText) {
      fullText = builtin.fallbackText;
      contentKind = 'Curated Full-Text Folio';
    } else {
      const blocks = [];
      if (workInfo?.firstSentence) {
        blocks.push(`Opening Line\n\n"${workInfo.firstSentence}"`);
      }
      if (workInfo?.description) {
        blocks.push(`Archival Synopsis & Scope\n\n${workInfo.description}`);
      }
      if (workInfo?.excerpts?.length) {
        blocks.push(`Recorded Excerpt\n\n${workInfo.excerpts.join('\n\n')}`);
      }
      if (workInfo?.subjects?.length) {
        blocks.push(`Catalog Subjects & Topics\n\n${workInfo.subjects.join(' • ')}`);
      }
      if (blocks.length === 0) {
        blocks.push(
          `Archival Reading Room Notice\n\n"${title}" by ${author} is indexed in Open Library (${workKey || 'Catalog Record'}). Because this edition is under copyright or lacks a plain-text OCR stream, use the "Scanned Folio View" tab above to inspect borrowable pages on Internet Archive or save study marginalia in the margin notebook.`
        );
      } else {
        blocks.push(
          `Study & Reading Guidance\n\nThis volume is presented as an Open Library Study Dossier. ${iaId ? 'Switch to the "Scanned Folio View" tab above to open the Internet Archive BookReader directly inside this page.' : 'Use the Marginalia Notebook on the right to record your study notes while reading.'}`
        );
      }
      fullText = blocks.join('\n\n');
      contentKind = workInfo?.excerpts?.length ? 'Open Library Excerpt & Dossier' : 'Open Library Study Dossier';
    }

    return {
      id: bookParams.id || workKey || title,
      title,
      author,
      year: bookParams.year || builtin?.year || 'Archival',
      source: bookParams.source || builtin?.source || 'Open Library',
      workKey,
      iaId,
      publicScan,
      contentKind,
      externalUrl: wikiInfo?.sourceUrl || (workKey ? `https://openlibrary.org${workKey}` : 'https://openlibrary.org'),
      embedUrl: iaId ? `https://archive.org/embed/${encodeURIComponent(iaId)}` : '',
      subjects: workInfo?.subjects || [],
      pages: ACSA.paginateBookText(fullText, 900)
    };
  };
})(window);
