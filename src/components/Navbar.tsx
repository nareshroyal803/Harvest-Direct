import { useState } from 'react';
import type { PageRoute } from '../types';

interface NavbarProps {
  activePage: PageRoute;
  cartCount: number;
  onNavigate: (page: PageRoute) => void;
}

const NAV_ITEMS: { key: Exclude<PageRoute, 'cart'>; label: string }[] = [
  { key: 'home', label: 'Home' },
  { key: 'marketplace', label: 'Marketplace' },
  { key: 'farmers', label: 'Our Farmers' },
  { key: 'account', label: 'Account' },
];

export function Navbar({ activePage, cartCount, onNavigate }: NavbarProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  function handleNav(page: PageRoute) {
    setMenuOpen(false);
    onNavigate(page);
  }

  return (
    <header className="sticky top-0 z-30 bg-surface-container-lowest border-b border-outline-variant">
      <div className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg h-16 flex items-center justify-between gap-gutter-md">
        <a
          href="#home"
          onClick={ev => {
            ev.preventDefault();
            handleNav('home');
          }}
          className="flex items-center gap-gutter-sm text-on-surface whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary rounded-full"
        >
          <span className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-primary text-on-primary">
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
              eco
            </span>
          </span>
          <span className="font-headline text-title-lg text-primary">HarvestDirect</span>
        </a>

        <nav className="hidden md:flex items-center gap-gutter-sm" aria-label="Primary navigation">
          {NAV_ITEMS.map(item => {
            const isActive = item.key === activePage;
            return (
              <a
                key={item.key}
                href={`#${item.key}`}
                onClick={ev => {
                  ev.preventDefault();
                  handleNav(item.key);
                }}
                aria-current={isActive ? 'page' : undefined}
                className={
                  isActive
                    ? 'px-gutter-md py-2 rounded-full bg-primary-container text-on-primary-container font-label text-label-lg whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary'
                    : 'px-gutter-md py-2 rounded-full text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface font-label text-label-lg transition-colors duration-state-change whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary'
                }
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        <div className="flex items-center gap-gutter-sm shrink-0">
          <a
            href="#cart"
            onClick={ev => {
              ev.preventDefault();
              handleNav('cart');
            }}
            aria-current={activePage === 'cart' ? 'page' : undefined}
            className="inline-flex items-center gap-gutter-sm px-gutter-md py-2 rounded-full bg-primary text-on-primary font-label text-label-lg hover:bg-on-primary-container transition-colors duration-state-change whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              shopping_basket
            </span>
            <span>Cart</span>
            <span className="inline-flex items-center justify-center min-w-6 h-6 px-1.5 rounded-full bg-accent text-on-accent font-mono text-label-sm tabular-nums">
              {cartCount}
            </span>
          </a>

          <button
            type="button"
            onClick={() => setMenuOpen(open => !open)}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-full bg-surface-container-low text-on-surface border border-outline-variant focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            aria-label="Toggle menu"
            aria-expanded={menuOpen}
          >
            <span className="material-symbols-outlined text-title-lg">
              {menuOpen ? 'close' : 'menu'}
            </span>
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav
          className="md:hidden border-t border-outline-variant bg-surface-container-lowest px-gutter-md py-gutter-md flex flex-col gap-gutter-xs"
          aria-label="Mobile navigation"
        >
          {NAV_ITEMS.map(item => {
            const isActive = item.key === activePage;
            return (
              <a
                key={item.key}
                href={`#${item.key}`}
                onClick={ev => {
                  ev.preventDefault();
                  handleNav(item.key);
                }}
                aria-current={isActive ? 'page' : undefined}
                className={
                  isActive
                    ? 'px-gutter-md py-2.5 rounded-DEFAULT bg-primary-container text-on-primary-container font-label text-label-lg'
                    : 'px-gutter-md py-2.5 rounded-DEFAULT text-on-surface font-label text-label-lg hover:bg-surface-container-low'
                }
              >
                {item.label}
              </a>
            );
          })}
        </nav>
      )}
    </header>
  );
}
