import type { PageRoute } from '../types';

interface FooterProps {
  onNavigate: (page: PageRoute) => void;
}

const FOOTER_LINKS: { key: PageRoute; label: string }[] = [
  { key: 'home', label: 'Home' },
  { key: 'marketplace', label: 'Marketplace' },
  { key: 'farmers', label: 'Our Farmers' },
  { key: 'account', label: 'Account' },
  { key: 'cart', label: 'Cart & Direct Order' },
];

export function Footer({ onNavigate }: FooterProps) {
  return (
    <footer className="mt-auto bg-surface-container-lowest border-t border-outline-variant">
      <div className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg py-gutter-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-gutter-lg">
        <div className="flex flex-col gap-gutter-xs">
          <div className="flex items-center gap-gutter-sm">
            <span className="material-symbols-outlined text-primary text-title-lg" aria-hidden="true">
              eco
            </span>
            <span className="font-headline text-title-lg text-on-surface">HarvestDirect</span>
          </div>
          <p className="font-body text-body-sm text-on-surface-variant text-balance">
            Direct from local partner farms to your kitchen, harvested daily.
          </p>
        </div>

        <nav
          className="flex flex-wrap items-center gap-gutter-lg font-label text-label-md text-on-surface-variant"
          aria-label="Footer navigation"
        >
          {FOOTER_LINKS.map(link => (
            <a
              key={link.key}
              href={`#${link.key}`}
              onClick={ev => {
                ev.preventDefault();
                onNavigate(link.key);
              }}
              className="hover:text-primary transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary rounded-sm"
            >
              {link.label}
            </a>
          ))}
        </nav>
      </div>
    </footer>
  );
}
