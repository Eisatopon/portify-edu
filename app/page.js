'use client';
import { useState, useEffect, useRef, useMemo, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { coverSrc, smallCoverSrc } from '@/src/lib/cover';
import BookCard from '@/src/components/BookCard';
import PsmaSearchResults from '@/src/components/PsmaSearchResults';
import Filters from '@/src/components/Filters';
import { useBookFilters } from '@/src/hooks/useBookFilters';
import { getSupabase } from '@/src/lib/supabase';
import { LEVEL_BADGE } from '@/src/lib/constants';
import InstallPWA from '@/src/components/InstallPWA';
import Icon from '@/src/components/Icon';
import SiteHeader from '@/src/components/SiteHeader';
import MobileNav from '@/src/components/MobileNav';
import RecentlyViewed from '@/src/components/RecentlyViewed';
import TrendingBooks from '@/src/components/TrendingBooks';
import { bookSlug } from '@/src/lib/slug';
import { gradeInQuery, namesClass } from '@/src/lib/search';
import { shortTypeLabel } from '@/src/lib/bookType';
import { bookKey } from '@/src/lib/bookKey';
import ShareListButton from '@/src/components/ShareListButton';

const LEVELS = [
  { key: 'dimotiko', label: 'Δημοτικό', icon: 'dimotiko', grades: 'Α΄ – ΣΤ΄', color: 'var(--green-deep)', btnColor: 'var(--green)', desc: 'Γλώσσα, Μαθηματικά, Ιστορία και άλλα για τις 6 τάξεις' },
  { key: 'gymnasio', label: 'Γυμνάσιο', icon: 'gymnasio', grades: 'Α΄ – Γ΄',  color: 'var(--amber-deep)', btnColor: 'var(--amber)', desc: 'Φυσική, Χημεία, Αρχαία και άλλα για τις 3 τάξεις' },
  { key: 'lykeio',   label: 'Λύκειο',   icon: 'lykeio', grades: 'Α΄',  color: 'var(--violet-deep)', btnColor: 'var(--violet)', desc: 'Άλγεβρα, Βιολογία, Χημεία και άλλα για την Α΄ Λυκείου' },
];

function useCounter(target, duration = 1500) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    let start = 0;
    const step = target / (duration / 16);
    const timer = setInterval(() => {
      start += step;
      if (start >= target) { setCount(target); clearInterval(timer); }
      else setCount(Math.floor(start));
    }, 16);
    return () => clearInterval(timer);
  }, [target, duration]);
  return count;
}

function useFavorites(allBooks) {
  const [favs, setFavs] = useState([]);
  useEffect(() => {
    try {
      const v2 = localStorage.getItem('portify_favs_v2');
      if (v2) { setFavs(JSON.parse(v2)); return; }
      // Wait until books are loaded before migrating (avoids wiping v1 favs)
      if (!allBooks.length) return;
      // Migrate v1 (pdfUrl) -> v2 (book.id) once
      const v1 = JSON.parse(localStorage.getItem('portify_favs') || '[]');
      const urlToId = new Map(allBooks.map(b => [b.pdfUrl, bookKey(b)]));
      const migrated = v1.map(url => urlToId.get(url)).filter(Boolean);
      localStorage.setItem('portify_favs_v2', JSON.stringify(migrated));
      setFavs(migrated);
    } catch {}
  }, [allBooks]);
  function toggle(id) {
    setFavs(prev => {
      const next = prev.includes(id) ? prev.filter(f => f !== id) : [...prev, id];
      try { localStorage.setItem('portify_favs_v2', JSON.stringify(next)); } catch {}
      return next;
    });
  }
  return { favs, toggle };
}

function SkeletonGrid() {
  return (
    <div className="books-grid">
      {[...Array(10)].map((_, i) => (
        <div key={i} className="skeleton-card">
          <div className="skeleton-cover" />
          <div className="skeleton-line" />
          <div className="skeleton-line short" />
          <div className="skeleton-line btn" />
        </div>
      ))}
    </div>
  );
}

function QueryParamSync({ setLevel, setShowFavs, setSheetOpen, onQuery }) {
  const searchParams = useSearchParams();
  useEffect(() => {
    const lvl = searchParams.get('level');
    if (lvl && ['dimotiko','gymnasio','lykeio'].includes(lvl)) {
      setLevel(lvl);
      setShowFavs(false);
    }
    const q = searchParams.get('q')?.trim();
    if (q) onQuery(q);
    if (searchParams.get('favs') === '1') setShowFavs(true);
    if (searchParams.get('openFilters') === '1') {
      if (!lvl) setLevel('dimotiko');
      setSheetOpen(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);
  return null;
}

function HomePageInner() {
  const [sheetOpen, setSheetOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [showFavs, setShowFavs] = useState(false);
  const [searched, setSearched] = useState(false);
  const [allBooks, setAllBooks] = useState([]);
  const [booksLoading, setBooksLoading] = useState(true);
  useEffect(() => {
    import('@/src/data/books.json').then(m => { setAllBooks(m.default); setBooksLoading(false); });
  }, []);
  const byLevel = useMemo(() => {
    const acc = { dimotiko: 0, gymnasio: 0, lykeio: 0 };
    allBooks.forEach(b => { if (acc[b.level] !== undefined) acc[b.level]++; });
    return acc;
  }, [allBooks]);
  const count = useCounter(allBooks.length);
  const searchRef = useRef(null);
  const { favs, toggle: toggleFav } = useFavorites(allBooks);

  const {
    level, grade, subject, query,
    inputValue, setInputValue,
    setLevel, toggleGrade, toggleSubject,
    submitSearch, clearSearch, clearAll,
    filtered, grades, subjects, hasFilters,
    liveResults, showLiveResults,
  } = useBookFilters(allBooks, null);

  // Listen for custom event from MobileNav to open the filters bottom sheet
  useEffect(() => {
    function handleOpen() {
      if (!level) setLevel('dimotiko');
      setSheetOpen(true);
    }
    window.addEventListener('portify:open-filters', handleOpen);
    return () => window.removeEventListener('portify:open-filters', handleOpen);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [level]);

  useEffect(() => {
    setDropdownOpen(showLiveResults && liveResults.length > 0 && !searched);
  }, [showLiveResults, liveResults, searched]);

  useEffect(() => {
    function handleClick(e) {
      if (searchRef.current && !searchRef.current.contains(e.target)) setDropdownOpen(false);
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  function handleSearch(e) {
    e.preventDefault();
    if (inputValue.trim()) {
      setDropdownOpen(false);
      setLoading(true);
      setSearched(true);
      setTimeout(() => { submitSearch(inputValue.trim()); setLoading(false); }, 300);
    }
  }

  // A search that comes from the top bar of another page (/?q=…).
  function openQuery(q) {
    setSearched(true);
    setInputValue(q);
    submitSearch(q);
  }

  function handleLevelClick(key) {
    setShowFavs(false);
    setLevel(key);
    window.scrollTo(0, 0);
  }

  function handleLiveResultClick(book) {
    setDropdownOpen(false);
    setInputValue(book.subject);
    submitSearch(book.subject);
    setSearched(true);
  }

  const favBooks = allBooks.filter(b => favs.includes(bookKey(b)));
  const currentLevel = LEVELS.find(l => l.key === level);
  const activeFiltersCount = (grade ? 1 : 0) + (subject ? 1 : 0);
  const showBooks = !!(level || query || showFavs);
  // Once a choice is made the hero shrinks to its search box. While someone is
  // still typing it stays, so the box does not move under their fingers.
  const compact = !!(level || showFavs || (query && searched));
  // Of the Lyceum we only have the first class, so say so instead of «not found».
  const missingGrade = !showFavs && query && { 11: 'Β΄', 12: 'Γ΄' }[gradeInQuery(query)];
  // Digital items are matched by title, so with a class in the query they only add noise above the books.
  const showPsma = !showFavs && query && !missingGrade && !(filtered.length > 0 && namesClass(query));
  const displayBooks = showFavs ? favBooks : filtered;

  // Popularity sort — fetch aggregate ratings once, sort by (count, avg)
  const [sortBy, setSortBy] = useState('default');
  const [ratingsMap, setRatingsMap] = useState(null);
  useEffect(() => {
    let alive = true;
    (async () => {
      const sb = getSupabase();
      if (!sb) return;
      const { data, error } = await sb.from('ratings').select('book_id, stars');
      if (!alive || error || !data) return;
      const m = {};
      for (const r of data) {
        const e = m[r.book_id] || (m[r.book_id] = { sum: 0, count: 0 });
        e.sum += r.stars; e.count += 1;
      }
      for (const k in m) m[k].avg = m[k].sum / m[k].count;
      setRatingsMap(m);
    })();
    return () => { alive = false; };
  }, []);

  const sortedBooks = useMemo(() => {
    if (sortBy !== 'popular' || !ratingsMap) return displayBooks;
    const score = (b) => {
      const r = ratingsMap[bookKey(b)];
      if (!r) return { c: 0, a: 0 };
      return { c: r.count, a: r.avg };
    };
    return [...displayBooks].sort((x, y) => {
      const sx = score(x), sy = score(y);
      // Wilson-ish: περισσότερες + καλύτερες αξιολογήσεις πρώτα
      return (sy.a * sy.c) - (sx.a * sx.c) || sy.c - sx.c || sy.a - sx.a;
    });
  }, [displayBooks, sortBy, ratingsMap]);

  // Paginate the grid so selecting a level renders instantly (no 200+ cards at once)
  const PAGE_SIZE = 24;
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [level, grade, subject, query, showFavs, sortBy]);
  const visibleBooks = sortedBooks.slice(0, visibleCount);

  return (
    <>
      <Suspense fallback={null}>
        <QueryParamSync setLevel={setLevel} setShowFavs={setShowFavs} setSheetOpen={setSheetOpen} onQuery={openQuery} />
      </Suspense>
      <SiteHeader home onFavs={() => { clearAll(); setShowFavs(true); window.scrollTo(0, 0); }} favCount={favs.length} />

      <main id="main">
      <section className={`hero${compact ? ' compact' : ''}`}>
        <div className="hero-inner">
          <h1>Όλα τα σχολικά βιβλία<br /><em>σε ένα μέρος</em></h1>
          <p className="hero-sub">Όλο το <strong>πολλαπλό βιβλίο</strong> και χιλιάδες <strong>Ψηφιακά Μαθησιακά Αντικείμενα (ΨΜΑ)</strong> — βίντεο, ασκήσεις &amp; διαδραστικό υλικό, για Δημοτικό, Γυμνάσιο και Α΄ Λυκείου</p>

          <div ref={searchRef} style={{ position: 'relative', maxWidth: 540, margin: '0 auto' }}>
            <form className="search-wrap" onSubmit={handleSearch} style={{ position: 'relative', maxWidth: '100%', margin: 0 }}>
              <span className="search-icon"><Icon name="search" /></span>
              <input type="text" value={inputValue} onChange={e => { setInputValue(e.target.value); if (!level && !showFavs) setSearched(false); }}
                onFocus={() => !searched && liveResults.length > 0 && setDropdownOpen(true)}
                placeholder="π.χ. Μαθηματικά Γ΄ Γυμνασίου, Φυσική, Ιστορία..." />
              <button type="button" aria-label="Καθαρισμός αναζήτησης" className={`search-clear${inputValue ? ' visible' : ''}`} onClick={() => { clearSearch(); setDropdownOpen(false); }}>✕</button>
              <button type="submit" className="search-btn">Αναζήτηση</button>
            </form>

            {dropdownOpen && liveResults.length > 0 && (
              <div style={{ position: 'absolute', top: 'calc(100% + 8px)', left: 0, right: 0, background: '#fff', borderRadius: 12, boxShadow: '0 8px 32px rgba(0,0,0,0.18)', zIndex: 200, overflow: 'hidden', border: '1px solid #e2e8f0' }}>
                {liveResults.map((book, i) => {
                  const lc = LEVEL_BADGE[book.level];
                  return (
                    <button key={i} onClick={() => handleLiveResultClick(book)}
                      style={{ display: 'flex', alignItems: 'center', gap: 12, width: '100%', padding: '10px 16px', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left', borderBottom: '1px solid #f1f5f9', fontFamily: 'inherit' }}
                      onMouseEnter={e => e.currentTarget.style.background = '#f8fafc'}
                      onMouseLeave={e => e.currentTarget.style.background = 'none'}
                    >
                      {coverSrc(book) ? (
                        <Image src={smallCoverSrc(book)} alt="" width={36} height={48} style={{ width: 36, height: 48, objectFit: 'cover', borderRadius: 4, flexShrink: 0 }} />
                      ) : (
                        <div style={{ width: 36, height: 48, background: '#f1f5f9', borderRadius: 4, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#475569' }}><Icon name="book" /></div>
                      )}
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: 13, fontWeight: 600, color: '#0f172a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{book.title}</div>
                        <div style={{ fontSize: 11, color: '#5d6b81', marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{[book.gradeLabel, shortTypeLabel(book.type), book.publisher].filter(Boolean).join(' · ')}</div>
                      </div>
                      <span style={{ fontSize: 10, fontWeight: 600, padding: '2px 8px', borderRadius: 20, background: lc.bg, color: lc.text, flexShrink: 0 }}>{lc.label}</span>
                    </button>
                  );
                })}
                <button onClick={handleSearch}
                  style={{ display: 'block', width: '100%', padding: '10px 16px', background: '#f8fafc', border: 'none', cursor: 'pointer', fontSize: 13, color: '#1a4fa8', fontWeight: 600, fontFamily: 'inherit', textAlign: 'center' }}>
                  Δες όλα τα αποτελέσματα για «{inputValue}» →
                </button>
              </div>
            )}
          </div>

          <div className="hero-ai">
            <button
              type="button"
              data-testid="hero-ai-cta"
              onClick={() => window.dispatchEvent(new Event('portify:open-ai'))}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '11px 20px', borderRadius: 999, border: '1.5px solid rgba(255,255,255,0.55)', background: 'rgba(255,255,255,0.14)', color: '#fff', fontSize: 14.5, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', backdropFilter: 'blur(4px)' }}
            >
              <Icon name="chat" />
              <span>Ρώτησε τον AI βοηθό<span className="hero-ai-more"> για οποιοδήποτε βιβλίο</span></span>
            </button>
          </div>

          <div className="hero-stats">
            <div className="hero-stat"><div className="n">{count}</div><div className="l">βιβλία</div></div>
            <div className="hero-stat"><div className="n">22.000+</div><div className="l">Μαθησιακά Αντικείμενα (ΨΜΑ)</div></div>
          </div>
        </div>
      </section>

      {/* LANDING */}
      {!showBooks && (
        <div className="landing">
          <h2>Διάλεξε βαθμίδα</h2>
          <div className="level-cards-grid">
            {LEVELS.map(l => (
              <button key={l.key} onClick={() => handleLevelClick(l.key)} className="level-card" style={{ '--accent': l.btnColor, '--accent-text': l.color }}>
                <span className="level-card-icon"><Icon name={l.icon} size={30} /></span>
                <span className="level-card-text">
                  <span className="level-card-name">{l.label}</span>
                  <span className="level-card-meta">{l.grades} · {byLevel[l.key] || '…'} βιβλία</span>
                  <span className="level-card-desc">{l.desc}</span>
                </span>
                <span className="level-card-go"><Icon name="right" size={22} /></span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Below the 3 level cards: Trending + Recently viewed */}
      {!showBooks && (
        <>
          <TrendingBooks allBooks={allBooks} />
          <RecentlyViewed allBooks={allBooks} />
        </>
      )}

      {/* BOOKS VIEW */}
      {showBooks && (
        <>
          <div className="level-tabs">
            <div className="level-tabs-inner">
              <button onClick={() => { clearAll(); setShowFavs(false); }} className="ltab" style={{ color: 'var(--text-3)' }}>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" style={{ marginRight: 4 }}>
                  <path d="M10 3L5 8L10 13" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                </svg>
                Πίσω
              </button>
              {LEVELS.map(l => (
                <button key={l.key} onClick={() => handleLevelClick(l.key)} className={`ltab${level === l.key && !showFavs ? ' active' : ''}`}>
                  <Icon name={l.icon} size={18} /> {l.label} <span className="cnt">{byLevel[l.key]}</span>
                </button>
              ))}
              <button onClick={() => { clearAll(); setShowFavs(true); }} className={`ltab${showFavs ? ' active' : ''}`} style={{ color: showFavs ? '#c2410c' : undefined }}>
                <Icon name="heart" size={18} /> Αγαπημένα <span className="cnt">{favs.length}</span>
              </button>
            </div>
          </div>

          <div className="page-main">
            {!showFavs && <Filters grades={grades} subjects={subjects} activeGrade={grade} activeSubject={subject} onGrade={toggleGrade} onSubject={toggleSubject} />}
            <div className="content">
              {!showFavs && hasFilters && (
                <div className="chips-bar">
                  <span className="chips-label">Φίλτρα:</span>
                  {grade && <span className="chip">{grades.find(g => g.grade === grade)?.label}<button onClick={() => toggleGrade(grade)}>×</button></span>}
                  {subject && <span className="chip">{subject}<button onClick={() => toggleSubject(subject)}>×</button></span>}
                  {query && <span className="chip">«{query}»<button onClick={clearSearch}>×</button></span>}
                  <button className="clear-all-btn" onClick={clearAll}>Καθαρισμός</button>
                </div>
              )}
              {!showFavs && level && grades.length > 1 && (
                <div className="grade-chips">
                  {grades.map(g => (
                    <button key={g.grade} type="button" aria-pressed={grade === g.grade} onClick={() => toggleGrade(g.grade)}>{g.label}</button>
                  ))}
                </div>
              )}
              <p className="results-info">
                {showFavs ? (
                  <><strong>{favBooks.length}</strong> αγαπημένα βιβλία</>
                ) : (
                  <><strong>{filtered.length}</strong> βιβλία
                  {currentLevel && <> · <strong style={{ color: currentLevel.color }}>{currentLevel.label}</strong></>}
                  {subject && <> · <strong>{subject}</strong></>}
                  {grade && <> · <strong>{grades.find(g => g.grade === grade)?.label}</strong></>}</>
                )}
              </p>
              {showFavs && favBooks.length > 0 && <ShareListButton books={favBooks} />}
              {showPsma && <PsmaSearchResults query={query} books={allBooks} level={level} />}
              {!showFavs && sortedBooks.length > 1 && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, margin: '0 0 14px' }} data-testid="sort-control">
                  <label htmlFor="sortBy" style={{ fontSize: 13, color: 'var(--text-2)', fontWeight: 600 }}>Ταξινόμηση:</label>
                  <select
                    id="sortBy"
                    data-testid="sort-select"
                    value={sortBy}
                    onChange={e => setSortBy(e.target.value)}
                    style={{ padding: '7px 10px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--white)', color: 'var(--text)', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}
                  >
                    <option value="default">Προεπιλογή</option>
                    <option value="popular">Δημοφιλή (καλύτερη βαθμολογία)</option>
                  </select>
                </div>
              )}
              {(loading || booksLoading) ? <SkeletonGrid /> : (
                <div className="books-grid">
                  {displayBooks.length === 0 ? (
                    <div className="empty-state">
                      <div className="empty-icon"><Icon name={showFavs ? 'heart' : 'book'} size={52} /></div>
                      <h3>{showFavs ? 'Δεν έχεις αγαπημένα ακόμα' : missingGrade ? `Δεν έχουμε ακόμη βιβλία για τη ${missingGrade} Λυκείου` : (query ? 'Δεν βρέθηκαν βιβλία με αυτόν τον τίτλο' : 'Δεν βρέθηκαν βιβλία')}</h3>
                      <p>{showFavs ? 'Πάτα την καρδιά σε ένα βιβλίο για να το αποθηκεύσεις' : missingGrade ? 'Από το Λύκειο υπάρχουν προς το παρόν μόνο τα βιβλία της Α΄ τάξης.' : (query ? 'Κανένας τίτλος βιβλίου δεν ταιριάζει. Δες παραπάνω αν βρέθηκε κάτι στο ψηφιακό υλικό, ή δοκίμασε άλλη λέξη.' : 'Δοκίμασε διαφορετικά φίλτρα')}</p>
                      {missingGrade
                        ? <Link href="/lykeio" className="btn-reset" style={{ textDecoration: 'none', display: 'inline-block' }}>Δες την Α΄ Λυκείου</Link>
                        : <button className="btn-reset" onClick={() => { clearAll(); setShowFavs(false); }}>Επιστροφή</button>}
                    </div>
                  ) : (
                    visibleBooks.map((book, i) => (
                      <BookCard key={bookKey(book)} book={book} isFav={favs.includes(bookKey(book))} onToggleFav={() => toggleFav(bookKey(book))} />
                    ))
                  )}
                </div>
              )}
              {!loading && !booksLoading && displayBooks.length > visibleCount && (
                <div style={{ display: 'flex', justifyContent: 'center', marginTop: 24 }}>
                  <button
                    className="btn-reset"
                    data-testid="load-more-books-btn"
                    onClick={() => setVisibleCount(c => c + PAGE_SIZE)}
                  >
                    Δείξε περισσότερα ({displayBooks.length - visibleCount})
                  </button>
                </div>
              )}
            </div>
          </div>

          <button className="mobile-filter-btn" onClick={() => setSheetOpen(true)}>
            <Icon name="filter" size={18} /> Φίλτρα {activeFiltersCount > 0 && <span style={{ background: 'rgba(255,255,255,0.3)', borderRadius: 20, padding: '1px 8px', fontSize: 12 }}>{activeFiltersCount}</span>}
          </button>

          <div className={`bottom-sheet-overlay${sheetOpen ? ' open' : ''}`} onClick={() => setSheetOpen(false)} />
          <div className={`bottom-sheet${sheetOpen ? ' open' : ''}`}>
            <div className="bottom-sheet-handle" />
            <div className="bottom-sheet-header">
              <h3>Φίλτρα</h3>
              <button className="bottom-sheet-close" onClick={() => setSheetOpen(false)}>×</button>
            </div>
            <div className="bottom-sheet-body">
              {grades.length > 0 && (
                <>
                  <p className="bs-section-title">Τάξη</p>
                  <div className="bs-grid">
                    {grades.map(g => (
                      <button key={g.grade} className={`bs-btn${grade === g.grade ? ' active' : ''}`} onClick={() => toggleGrade(g.grade)}>
                        <span>{g.label}</span><span className="bs-count">{g.count}</span>
                      </button>
                    ))}
                  </div>
                </>
              )}
              {subjects.length > 0 && (
                <>
                  <p className="bs-section-title">Μάθημα</p>
                  <div className="bs-grid">
                    {subjects.map(s => (
                      <button key={s.subject} className={`bs-btn${subject === s.subject ? ' active' : ''}`} onClick={() => toggleSubject(s.subject)}>
                        <span>{s.subject}</span><span className="bs-count">{s.count}</span>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
            <button className="bs-apply" onClick={() => setSheetOpen(false)}>
              Εμφάνισε {filtered.length} βιβλία
            </button>
          </div>
        </>
      )}

      <MobileNav />
      <InstallPWA />

      </main>

      <footer className="footer">
        <div style={{ maxWidth: 1100, margin: '0 auto', padding: '0 20px' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 24, justifyContent: 'center', marginBottom: 16 }}>
            <Link href="/pollaplo-vivlio" style={{ color: 'var(--text-2)', textDecoration: 'none', fontSize: 13 }} data-testid="footer-link-pollaplo">Πολλαπλό Βιβλίο</Link>
            <Link href="/dimotiko" style={{ color: 'var(--text-2)', textDecoration: 'none', fontSize: 13 }} data-testid="footer-link-dimotiko">Βιβλία Δημοτικού</Link>
            <Link href="/gymnasio" style={{ color: 'var(--text-2)', textDecoration: 'none', fontSize: 13 }} data-testid="footer-link-gymnasio">Βιβλία Γυμνασίου</Link>
            <Link href="/lykeio" style={{ color: 'var(--text-2)', textDecoration: 'none', fontSize: 13 }} data-testid="footer-link-lykeio">Βιβλία Λυκείου</Link>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 24, justifyContent: 'center', marginBottom: 16 }}>
            <Link href="/about" style={{ color: 'var(--text-2)', textDecoration: 'none', fontSize: 13 }}>Σχετικά</Link>
            <Link href="/epikoinonia" style={{ color: 'var(--text-2)', textDecoration: 'none', fontSize: 13 }}>Επικοινωνία</Link>
            <Link href="/privacy" style={{ color: 'var(--text-2)', textDecoration: 'none', fontSize: 13 }}>Πολιτική Απορρήτου</Link>
            <Link href="/terms" style={{ color: 'var(--text-2)', textDecoration: 'none', fontSize: 13 }}>Όροι Χρήσης</Link>
          </div>
          <p style={{ fontSize: 13, textAlign: 'center' }}>
            Το Portify συγκεντρώνει όλο το <strong>πολλαπλό βιβλίο</strong> και πλέον και <strong>χιλιάδες Ψηφιακά Μαθησιακά Αντικείμενα (ΨΜΑ)</strong> — διαδραστικό υλικό, βίντεο, εικόνες και ασκήσεις. Το πολλαπλό βιβλίο και τα ΨΜΑ προέρχονται από τη <a href="https://ebooksdl.cti.gr" target="_blank" rel="noopener noreferrer">Ψηφιακή Βιβλιοθήκη Μελίσπη</a> του ΙΤΥΕ Διόφαντος.
          </p>
          <p style={{ fontSize: 11, textAlign: 'center', color: 'var(--text-3)', marginTop: 8 }}>© {new Date().getFullYear()} Portify · Δωρεάν εκπαιδευτική υπηρεσία</p>
        </div>
      </footer>
    </>
  );
}

export default function HomePage() {
  return <HomePageInner />;
}
