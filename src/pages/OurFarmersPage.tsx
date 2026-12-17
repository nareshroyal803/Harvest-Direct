import { SafeImage } from '../components/SafeImage';
import { FARMERS } from '../data/harvestData';

interface OurFarmersPageProps {
  onShopFarmer: (farmKeyword: string) => void;
}

export function OurFarmersPage({ onShopFarmer }: OurFarmersPageProps) {
  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-md sm:px-gutter-lg py-gutter-xl flex flex-col gap-gutter-xl">
      <section className="flex flex-col gap-gutter-sm max-w-prose">
        <h1 className="font-display text-headline-lg-mobile md:text-headline-lg text-on-surface">
          Meet the Growers Behind Your Food
        </h1>
        <p className="font-body text-body-lg text-on-surface-variant text-pretty">
          Every harvest is grown by smallholder families we partner with directly—no middlemen, no
          cold storage.
        </p>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg items-stretch">
        {FARMERS.map(farmer => (
          <article
            key={farmer.id}
            className="h-full bg-surface-container-lowest rounded-lg border border-outline-variant p-gutter-lg flex flex-col sm:flex-row gap-gutter-lg shadow-sm"
          >
            <div className="sm:w-40 shrink-0 rounded-md overflow-hidden bg-surface-container-low self-start w-full">
              <SafeImage
                src={farmer.image}
                alt={farmer.name}
                className="w-full h-56 sm:h-44 object-cover"
                fallbackIcon="person"
              />
            </div>

            <div className="flex flex-col justify-between gap-gutter-md flex-1">
              <div className="flex flex-col gap-gutter-sm">
                <div className="flex flex-wrap items-center justify-between gap-gutter-xs">
                  <h2 className="font-headline text-title-lg text-on-surface">{farmer.name}</h2>
                  <span className="inline-flex items-center px-gutter-sm py-1 rounded-full bg-accent-container text-on-accent-container font-label text-label-sm">
                    {farmer.badge}
                  </span>
                </div>

                <p className="inline-flex items-center gap-gutter-xs font-body text-body-sm text-primary">
                  <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                    location_on
                  </span>
                  {farmer.location}
                </p>

                <p className="font-body text-body-md text-on-surface-variant text-pretty">
                  {farmer.story}
                </p>
              </div>

              <div className="pt-gutter-sm border-t border-outline-variant flex items-end justify-between gap-gutter-sm">
                <div className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-sm text-on-surface-variant">
                    Main crops grown
                  </span>
                  <span className="font-label text-label-md text-on-surface">{farmer.crops}</span>
                </div>

                <button
                  type="button"
                  onClick={() => onShopFarmer(farmer.farmFilterKeyword)}
                  className="inline-flex items-center gap-1 font-label text-label-md text-primary hover:underline whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary rounded-sm"
                >
                  <span>Shop harvest</span>
                  <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                    arrow_forward
                  </span>
                </button>
              </div>
            </div>
          </article>
        ))}
      </section>
    </main>
  );
}
