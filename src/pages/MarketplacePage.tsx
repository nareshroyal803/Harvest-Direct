import { useEffect, useRef, useState } from 'react';
import { SafeImage } from '../components/SafeImage';
import { CATEGORIES } from '../data/harvestData';
import type { Product, ProductCategory } from '../types';

interface ProductCardProps {
  product: Product;
  onAdd: (product: Product, qty: number) => void;
}

function ProductCard({ product, onAdd }: ProductCardProps) {
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  function handleAddClick() {
    onAdd(product, qty);
    setAdded(true);
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => {
      setAdded(false);
    }, 1400);
  }

  return (
    <article className="h-full bg-surface-container-lowest rounded-lg border border-outline-variant p-gutter-md flex flex-col justify-between gap-gutter-md shadow-sm transition-shadow duration-state-change hover:shadow-md">
      <div className="flex flex-col gap-gutter-md">
        <div className="relative rounded-md overflow-hidden bg-surface-container-low">
          <SafeImage src={product.image} alt={product.name} className="w-full h-48 object-cover" />
          <span className="absolute top-2.5 left-2.5 inline-flex items-center px-gutter-sm py-1 rounded-full bg-primary-container text-on-primary-container font-label text-label-sm">
            {product.badge}
          </span>
        </div>

        <div className="flex flex-col gap-gutter-xs">
          <h2 className="font-headline text-title-lg text-on-surface">{product.name}</h2>
          <p className="font-body text-body-sm text-on-surface-variant">{product.farm}</p>
          <span className="font-mono text-mono-md text-primary tabular-nums mt-1">
            ₹{product.price} / {product.unit}
          </span>
        </div>
      </div>

      <footer className="flex items-center justify-between gap-gutter-sm pt-gutter-sm border-t border-outline-variant">
        <div className="inline-flex items-center rounded-full border border-outline-variant bg-surface-container-low p-1 shrink-0">
          <button
            type="button"
            onClick={() => setQty(q => Math.max(1, q - 1))}
            aria-label={`Decrease quantity for ${product.name}`}
            className="w-7 h-7 rounded-full inline-flex items-center justify-center text-on-surface hover:bg-surface-container-lowest cursor-pointer focus-visible:outline-2 focus-visible:outline-primary"
          >
            <span className="material-symbols-outlined text-body-md">remove</span>
          </button>
          <span className="w-7 text-center font-mono text-label-lg tabular-nums">{qty}</span>
          <button
            type="button"
            onClick={() => setQty(q => q + 1)}
            aria-label={`Increase quantity for ${product.name}`}
            className="w-7 h-7 rounded-full inline-flex items-center justify-center text-on-surface hover:bg-surface-container-lowest cursor-pointer focus-visible:outline-2 focus-visible:outline-primary"
          >
            <span className="material-symbols-outlined text-body-md">add</span>
          </button>
        </div>

        <button
          type="button"
          onClick={handleAddClick}
          className="flex-1 inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-2.5 rounded-full bg-primary text-on-primary font-label text-label-md hover:bg-on-primary-container transition-colors duration-state-change whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <span className="material-symbols-outlined text-body-md" aria-hidden="true">
            {added ? 'check' : 'shopping_basket'}
          </span>
          <span>{added ? 'Added' : 'Add to Cart'}</span>
        </button>
      </footer>
    </article>
  );
}

interface MarketplacePageProps {
  products: Product[];
  onAddToCart: (product: Product, qty: number) => void;
  searchQuery: string;
  onSearchQueryChange: (query: string) => void;
}

export function MarketplacePage({
  products,
  onAddToCart,
  searchQuery,
  onSearchQueryChange,
}: MarketplacePageProps) {
  const [selectedCategory, setSelectedCategory] = useState<ProductCategory>('All');

  const filteredProducts = products
    .filter(p => p.inStock !== false)
    .filter(p => {
      const matchesCat = selectedCategory === 'All' || p.category === selectedCategory;
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q || p.name.toLowerCase().includes(q) || p.farm.toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });

  function resetFilters() {
    setSelectedCategory('All');
    onSearchQueryChange('');
  }

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-md sm:px-gutter-lg py-gutter-xl flex flex-col gap-gutter-xl">
      <section className="flex flex-col gap-gutter-sm">
        <h1 className="font-display text-headline-lg-mobile md:text-headline-lg text-on-surface">
          Fresh Harvest Marketplace
        </h1>
        <p className="font-body text-body-md text-on-surface-variant max-w-prose">
          Browse today’s farm-gate produce. Every item is harvested the morning you order.
        </p>
      </section>

      {/* Filter Bar */}
      <section className="flex flex-col md:flex-row md:items-center justify-between gap-gutter-md bg-surface-container-lowest p-gutter-md rounded-lg border border-outline-variant">
        <div
          className="flex flex-wrap items-center gap-gutter-sm"
          role="group"
          aria-label="Produce categories"
        >
          {CATEGORIES.map(cat => {
            const isSelected = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={
                  isSelected
                    ? 'px-gutter-md py-2 rounded-full bg-primary text-on-primary font-label text-label-md transition-colors duration-state-change whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary'
                    : 'px-gutter-md py-2 rounded-full bg-surface-container-low text-on-surface-variant hover:bg-primary-container hover:text-on-primary-container font-label text-label-md transition-colors duration-state-change whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary'
                }
              >
                {cat}
              </button>
            );
          })}
        </div>

        <label className="relative flex items-center w-full md:w-80">
          <span className="sr-only">Search produce or farm</span>
          <span
            className="material-symbols-outlined absolute left-3.5 text-on-surface-variant text-title-md pointer-events-none"
            aria-hidden="true"
          >
            search
          </span>
          <input
            type="search"
            value={searchQuery}
            onChange={ev => onSearchQueryChange(ev.target.value)}
            placeholder="Search produce or farm..."
            className="w-full rounded-full border border-outline-variant bg-surface pl-10 pr-gutter-md py-2 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-2 focus:ring-primary-container focus:outline-none"
          />
        </label>
      </section>

      {/* Product Grid */}
      {filteredProducts.length > 0 ? (
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-lg items-stretch">
          {filteredProducts.map(prod => (
            <ProductCard key={prod.id} product={prod} onAdd={onAddToCart} />
          ))}
        </section>
      ) : (
        <section className="bg-surface-container-lowest rounded-lg border border-outline-variant p-gutter-xl text-center flex flex-col items-center gap-gutter-md">
          <span
            className="material-symbols-outlined text-headline-lg text-on-surface-variant"
            aria-hidden="true"
          >
            search_off
          </span>
          <p className="font-body text-body-lg text-on-surface-variant">
            No produce matches your current filter.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="px-gutter-lg py-2.5 rounded-full bg-primary text-on-primary font-label text-label-lg hover:bg-on-primary-container transition-colors cursor-pointer"
          >
            Reset Filters
          </button>
        </section>
      )}
    </main>
  );
}
