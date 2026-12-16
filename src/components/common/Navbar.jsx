import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, FileCheck2, Menu, X } from 'lucide-react';
import BrandLogo from './BrandLogo';
import Button from './Button';

const NAV_ITEMS = [
  { label: 'Home', path: '/', sectionId: 'home' },
  { label: 'Loan Solutions', path: '/', sectionId: 'solutions' },
  { label: 'How It Works', path: '/', sectionId: 'how-it-works' },
  { label: 'About Us', path: '/', sectionId: 'about-us' },
  { label: 'FAQ', path: '/', sectionId: 'faq' },
];

export default function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  function handleNavClick(event, item) {
    setMobileMenuOpen(false);

    if (item.sectionId === 'home' && location.pathname === '/') {
      event.preventDefault();
      if (location.hash) {
        navigate('/');
      }
      const prefersReduced =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
      window.scrollTo({ top: 0, behavior: prefersReduced ? 'auto' : 'smooth' });
      return;
    }

    if (location.pathname === '/' && item.sectionId) {
      event.preventDefault();
      const targetEl = document.getElementById(item.sectionId);
      if (targetEl) {
        const prefersReduced =
          typeof window !== 'undefined' &&
          window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
        targetEl.scrollIntoView({
          behavior: prefersReduced ? 'auto' : 'smooth',
          block: 'start',
        });
      }
      return;
    }

    if (item.sectionId && item.sectionId !== 'home') {
      event.preventDefault();
      navigate(`/#${item.sectionId}`);
    }
  }

  function handleApplyNowClick(event) {
    event.preventDefault();
    setMobileMenuOpen(false);
    navigate('/apply', { state: { restartApplication: Date.now() } });
  }

  return (
    <header className="sticky top-0 z-40 border-b border-[#E5EDF7] bg-white/96 text-[#102B68] backdrop-blur-md shadow-[0_3px_18px_rgba(20,55,110,0.04)]">
      <nav
        aria-label="Primary Navigation"
        className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8"
      >
        <Link
          to="/"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="MUKTIVA — Freedom Begins With Financial Clarity"
          className="flex shrink-0 items-center rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1558D6]"
        >
          <BrandLogo size="sm" surface="light" />
        </Link>

        {/* Desktop Pill Links matching reference topbar */}
        <div className="hidden items-center gap-1.5 xl:gap-2 lg:flex">
          {NAV_ITEMS.map((item) => {
            const isActive =
              item.sectionId === 'home'
                ? location.pathname === '/' && !location.hash
                : location.hash === `#${item.sectionId}`;
            function handleApplyNowClick(event) {
    event.preventDefault();
    setMobileMenuOpen(false);
    navigate('/apply', { state: { restartApplication: Date.now() } });
  }

  return (
              <Link
                key={item.label}
                to={item.sectionId === 'home' ? '/' : `/#${item.sectionId}`}
                onClick={(event) => handleNavClick(event, item)}
                className={`rounded-full border px-3 py-2 text-sm font-bold whitespace-nowrap transition-colors xl:px-3.5 ${
                  isActive
                    ? 'border-[#C9DCFF] bg-[#EDF4FF] text-[#1558D6]'
                    : 'border-transparent text-[#102B68] hover:border-[#D8E5F8] hover:bg-[#F7FAFF]'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </div>

        {/* Desktop Customer Actions (Track Application + Apply Now; zero admin CRM demos) */}
        <div className="hidden shrink-0 items-center gap-2 lg:flex xl:gap-2.5">
          <Button to="/customer/login" variant="outline" size="md">
            <FileCheck2 className="h-4 w-4 text-[#1558D6]" aria-hidden="true" />
            Track Application
          </Button>
          <Button to="/apply" onClick={handleApplyNowClick} size="md">
            Apply Now
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>

        {/* Mobile Actions */}
        <div className="flex shrink-0 items-center gap-2 lg:hidden">
          <Button
            to="/apply"
            onClick={handleApplyNowClick}
            size="sm"
            className="whitespace-nowrap"
          >
            Apply Now
          </Button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-navigation-drawer"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#cbdcf7] bg-white text-[#102B68] hover:bg-[#EDF6FF]"
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </nav>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div
          id="mobile-navigation-drawer"
          className="border-t border-[#E5EDF7] bg-white px-4 pb-5 pt-3 shadow-lg lg:hidden"
        >
          <div className="flex flex-col space-y-1">
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.label}
                to={item.sectionId === 'home' ? '/' : `/#${item.sectionId}`}
                onClick={(event) => handleNavClick(event, item)}
                className="rounded-xl px-3.5 py-2.5 text-sm font-bold text-[#102B68] hover:bg-[#EDF6FF] hover:text-[#1558D6]"
              >
                {item.label}
              </Link>
            ))}
          </div>
          <div className="mt-4 grid gap-2.5 border-t border-[#E5EDF7] pt-4">
            <Button
              to="/customer/login"
              variant="outline"
              fullWidth
              size="md"
              onClick={() => setMobileMenuOpen(false)}
            >
              <FileCheck2 className="h-4 w-4 text-[#1558D6]" aria-hidden="true" />
              Track Application &amp; Documents
            </Button>
            <Button
              to="/apply"
              fullWidth
              size="md"
              onClick={handleApplyNowClick}
            >
              Apply Now
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </div>
      )}
    </header>
  );
}
