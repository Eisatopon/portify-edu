// The same top bar on every page. The home page passes `onFavs` and `favCount`
// and has its own large search, so the small one shows only on the other pages.
import Link from 'next/link';
import Icon from './Icon';
import ThemeToggle from './ThemeToggle';

export default function SiteHeader({ home = false, onFavs, favCount = 0 }) {
  const logo = (
    <>
      <svg width="34" height="34" viewBox="0 0 32 32" aria-hidden="true" style={{ flexShrink: 0 }}>
        <rect width="32" height="32" rx="6" fill="#1a4fa8" />
        <rect x="8" y="6" width="16" height="20" rx="2" fill="white" />
        <rect x="8" y="6" width="8" height="20" rx="2" fill="#93c5fd" />
        <line x1="16" y1="6" x2="16" y2="26" stroke="#1a4fa8" strokeWidth="1.5" />
      </svg>
      <span>
        <span className="logo-name">Portify <span>Βιβλία</span></span>
        <span className="logo-sub">Ψηφιακά Μαθησιακά Αντικείμενα</span>
      </span>
    </>
  );
  const favs = (
    <>
      <Icon name="heart" size={18} fill={favCount > 0 ? 'currentColor' : 'none'} />
      <span className="header-fav-label">Αγαπημένα</span>
      {favCount > 0 && <span className="header-fav-count">{favCount}</span>}
    </>
  );
  return (
    <header className={`header${home ? '' : ' header-inside'}`}>
      <div className="header-inner">
        {home
          // On the home page a full reload returns it to its starting state.
          // eslint-disable-next-line @next/next/no-html-link-for-pages
          ? <a href="/" className="logo" aria-label="Portify — Αρχική">{logo}</a>
          : <Link href="/" className="logo" data-testid="brand-home" aria-label="Portify — Αρχική">{logo}</Link>}
        {!home && (
          <form action="/" className="header-search" role="search">
            <Icon name="search" size={18} />
            <input type="search" name="q" required placeholder="Αναζήτηση βιβλίου ή μαθήματος" aria-label="Αναζήτηση βιβλίου ή μαθήματος" />
          </form>
        )}
        <div className="header-actions">
          <ThemeToggle />
          {onFavs
            ? <button type="button" onClick={onFavs} className="header-fav" aria-label="Αγαπημένα">{favs}</button>
            : <Link href="/?favs=1" className="header-fav" aria-label="Αγαπημένα">{favs}</Link>}
        </div>
      </div>
    </header>
  );
}
