import { useEffect, useRef, useState } from 'react';
import { SafeImage } from '../components/SafeImage';
import {
  FEATURED_PRODUCTS,
  HERO_IMAGE,
  HOW_IT_WORKS,
  WHY_DIRECT,
} from '../data/harvestData';
import type { PageRoute, Product } from '../types';

interface HomePageProps {
  onAddToCart: (product: Product, qty?: number) => void;
  onNavigate: (page: PageRoute) => void;
}

export function HomePage({ onAddToCart, onNavigate }: HomePageProps) {
  const [addedId, setAddedId] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  function handleQuickAdd(product: Product) {
    onAddToCart(product, 1);
    setAddedId(product.id);
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => {
      setAddedId(null);
    }, 1400);
  }

  return (
    <main className="flex-1">
      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg py-gutter-xl lg:py-section">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
          <div className="lg:col-span-6 flex flex-col gap-gutter-lg items-start">
            <span className="inline-flex items-center gap-gutter-xs px-gutter-md py-1.5 rounded-full bg-accent-container text-on-accent-container font-label text-label-md">
              <span className="material-symbols-outlined text-label-lg" aria-hidden="true">
                wb_sunny
              </span>
              Harvested This Morning
            </span>

            <h1 className="font-display text-display-lg-mobile md:text-display-lg text-on-surface text-balance">
              Fresh From Local Farms, Straight to Your Kitchen
            </h1>

            <p className="font-body text-body-lg text-on-surface-variant text-pretty max-w-prose">
              Order seasonal vegetables, orchard fruits, and farmstead staples directly from local
              growers—picked at dawn and delivered to your doorstep the same day.
            </p>

            <div className="flex flex-wrap items-center gap-gutter-md">
              <button
                type="button"
                onClick={() => onNavigate('marketplace')}
                className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3.5 rounded-full bg-primary text-on-primary font-label text-label-lg transition-colors duration-state-change hover:bg-on-primary-container whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <span>Shop Fresh Produce</span>
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  arrow_forward
                </span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('farmers')}
                className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3.5 rounded-full bg-primary-container text-on-primary-container border border-outline-variant font-label text-label-lg transition-colors duration-state-change hover:bg-outline-variant whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <span>Meet Our Farmers</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="rounded-xl overflow-hidden border border-outline-variant bg-surface-container-lowest shadow-sm">
              <SafeImage
                src={HERO_IMAGE}
                alt="Freshly harvested tomatoes, mangoes, spinach, and raw honey on a sunlit farm table"
                className="w-full h-72 sm:h-96 object-cover"
                fallbackIcon="agriculture"
              />
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="bg-surface border-y border-outline-variant py-gutter-xl lg:py-section">
        <div className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg flex flex-col gap-gutter-xl">
          <div className="flex flex-col gap-gutter-xs max-w-prose">
            <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">
              How it works
            </h2>
            <p className="font-body text-body-md text-on-surface-variant">
              Three simple steps from morning harvest to your dinner table.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
            {HOW_IT_WORKS.map(step => (
              <article
                key={step.title}
                className="h-full bg-surface-container-lowest rounded-lg border border-outline-variant p-gutter-lg flex flex-col gap-gutter-md shadow-sm"
              >
                <span className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-primary-container text-on-primary-container">
                  <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                    {step.icon}
                  </span>
                </span>
                <h3 className="font-headline text-title-lg text-on-surface">{step.title}</h3>
                <p className="font-body text-body-md text-on-surface-variant text-pretty">
                  {step.desc}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Harvest Grid */}
      <section className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg py-gutter-xl lg:py-section flex flex-col gap-gutter-xl">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">
              Featured harvest
            </h2>
            <p className="font-body text-body-md text-on-surface-variant">
              Picked fresh today from our partner farms.
            </p>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('marketplace')}
            className="inline-flex items-center gap-gutter-xs font-label text-label-lg text-primary hover:underline cursor-pointer self-start sm:self-auto whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary rounded-sm"
          >
            <span>View all produce</span>
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              arrow_forward
            </span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-lg items-stretch">
          {FEATURED_PRODUCTS.map(prod => {
            const isAdded = addedId === prod.id;
            return (
              <article
                key={prod.id}
                className="h-full bg-surface-container-lowest rounded-lg border border-outline-variant p-gutter-md flex flex-col justify-between gap-gutter-md shadow-sm transition-shadow duration-state-change hover:shadow-md"
              >
                <div className="flex flex-col gap-gutter-md">
                  <div className="rounded-md overflow-hidden bg-surface-container-low">
                    <SafeImage
                      src={prod.image}
                      alt={prod.name}
                      className="w-full h-44 object-cover"
                    />
                  </div>
                  <div className="flex flex-col gap-gutter-xs">
                    <span className="self-start inline-flex items-center px-gutter-sm py-1 rounded-full bg-primary-container text-on-primary-container font-label text-label-sm">
                      {prod.farm}
                    </span>
                    <h3 className="font-headline text-title-lg text-on-surface">{prod.name}</h3>
                  </div>
                </div>

                <footer className="flex items-center justify-between gap-gutter-sm pt-gutter-sm border-t border-outline-variant">
                  <span className="font-mono text-mono-md text-primary tabular-nums">
                    ₹{prod.price} / {prod.unit}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleQuickAdd(prod)}
                    className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-2 rounded-full bg-primary text-on-primary font-label text-label-md hover:bg-on-primary-container transition-colors duration-state-change whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                      {isAdded ? 'check' : 'add_shopping_cart'}
                    </span>
                    <span>{isAdded ? 'Added' : 'Add'}</span>
                  </button>
                </footer>
              </article>
            );
          })}
        </div>
      </section>

      {/* Why Buy Direct */}
      <section className="bg-primary-container py-gutter-xl lg:py-section border-t border-outline-variant">
        <div className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg flex flex-col gap-gutter-xl">
          <div className="flex flex-col gap-gutter-xs max-w-prose">
            <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-primary-container">
              Why buy direct
            </h2>
            <p className="font-body text-body-md text-on-surface-variant">
              A fairer, fresher food system built around local growers.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
            {WHY_DIRECT.map(item => (
              <article
                key={item.title}
                className="h-full bg-surface-container-lowest rounded-lg border border-outline-variant p-gutter-lg flex flex-col gap-gutter-md shadow-sm"
              >
                <span className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-accent-container text-on-accent-container">
                  <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                    {item.icon}
                  </span>
                </span>
                <h3 className="font-headline text-title-lg text-on-surface">{item.title}</h3>
                <p className="font-body text-body-md text-on-surface-variant text-pretty">
                  {item.desc}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
