/* Book category definitions attached to window.ACSA */
(function (global) {
  const ACSA = (global.ACSA = global.ACSA || {});

  ACSA.BOOK_CATEGORIES = [
    {
      id: 'tech-stack',
      wingNumber: 'WING I',
      title: 'Tech Stack & Coding',
      badge: 'Learning Books',
      description: 'Programming languages, algorithms, web frameworks, and modern computing foundations.',
      image: './assets/images/collections/tech-stack.png',
      accentTone: 'tone-indigo',
      openLibraryParams: { q: 'programming software development' },
      gutendexQuery: 'programming computer',
      subTopics: ['Python', 'JavaScript', 'Algorithms', 'Computer Science', 'Web Development']
    },
    {
      id: 'ethical-hacking',
      wingNumber: 'WING II',
      title: 'Ethical Hacking & Security',
      badge: 'Cyber & Defense',
      description: 'Cryptography, network defense, penetration testing, and security engineering manuals.',
      image: './assets/images/collections/ethical-hacking.png',
      accentTone: 'tone-slate',
      openLibraryParams: { q: 'computer security hacking' },
      gutendexQuery: 'cryptography cipher',
      subTopics: ['Cybersecurity', 'Cryptography', 'Network Security', 'Penetration Testing', 'Linux']
    },
    {
      id: 'software-learning',
      wingNumber: 'WING III',
      title: 'Software & Systems Craft',
      badge: 'Engineering',
      description: 'Software architecture, operating systems, databases, Linux internals, and clean design.',
      image: './assets/images/collections/software-learning.svg',
      accentTone: 'tone-walnut',
      openLibraryParams: { q: 'software engineering algorithms' },
      gutendexQuery: 'engineering mathematics logic',
      subTopics: ['Software Engineering', 'Operating Systems', 'Databases', 'Clean Code', 'Design Patterns']
    },
    {
      id: 'drama',
      wingNumber: 'WING IV',
      title: 'Drama & Stage Plays',
      badge: 'Theater Folio',
      description: 'Classical tragedies, Elizabethan stage plays, Greek chorus works, and modern scripts.',
      image: './assets/images/collections/drama.png',
      accentTone: 'tone-oxblood',
      openLibraryParams: { subject: 'drama' },
      gutendexQuery: 'drama tragedy',
      subTopics: ['Shakespeare', 'Tragedy', 'Greek Drama', 'Theater', 'Plays']
    },
    {
      id: 'horror',
      wingNumber: 'WING V',
      title: 'Horror & Gothic Tales',
      badge: 'Nocturnal Wing',
      description: 'Victorian ghost stories, gothic castles, eldritch folklore, and macabre classics.',
      image: './assets/images/collections/horror.svg',
      accentTone: 'tone-plum',
      openLibraryParams: { subject: 'horror' },
      gutendexQuery: 'horror gothic',
      subTopics: ['Gothic Fiction', 'Ghost Stories', 'Dracula', 'Edgar Allan Poe', 'Supernatural']
    },
    {
      id: 'romance',
      wingNumber: 'WING VI',
      title: 'Romance & Epistles',
      badge: 'Heart & Ink',
      description: 'Timeless love stories, epistolary novels, Regency salons, and lyrical verse.',
      image: './assets/images/collections/romance.svg',
      accentTone: 'tone-sepia',
      openLibraryParams: { subject: 'romance' },
      gutendexQuery: 'romance love',
      subTopics: ['Jane Austen', 'Victorian Romance', 'Love Poetry', 'Charlotte Bronte', 'Classics']
    },
    {
      id: 'mystery',
      wingNumber: 'WING VII',
      title: 'Mystery & Detective',
      badge: 'Case Dossiers',
      description: 'Locked-room puzzles, Victorian sleuths, noir investigations, and deductive tales.',
      image: './assets/images/collections/mystery.svg',
      accentTone: 'tone-amber',
      openLibraryParams: { subject: 'mystery' },
      gutendexQuery: 'detective mystery',
      subTopics: ['Sherlock Holmes', 'Detective', 'Crime Fiction', 'Agatha Christie', 'Suspense']
    },
    {
      id: 'science-cosmos',
      wingNumber: 'WING VIII',
      title: 'Science & Cosmos',
      badge: 'Natural Philosophy',
      description: 'Astronomy, physics, celestial cartography, biology, and scientific voyages.',
      image: './assets/images/collections/science-cosmos.svg',
      accentTone: 'tone-forest',
      openLibraryParams: { subject: 'astronomy' },
      gutendexQuery: 'astronomy science',
      subTopics: ['Astronomy', 'Physics', 'Natural History', 'Charles Darwin', 'Mathematics']
    }
  ];
})(window);
