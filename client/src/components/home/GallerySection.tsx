import { useMemo, useState } from 'react';
import type { GalleryCategory, GalleryItem } from '../../types';
import { Button, Reveal, SafeImage, SegmentedControl } from '../ui';
import { GalleryLightbox } from './GalleryLightbox';

interface GallerySectionProps {
  items: GalleryItem[];
  isLoading: boolean;
  error: string | null;
  onRetry: () => void;
}

type GalleryFilter = 'ALL' | GalleryCategory;

const FILTER_OPTIONS: { value: GalleryFilter; label: string }[] = [
  { value: 'ALL', label: 'Все' },
  { value: 'HAIRCUT', label: 'Стрижки' },
  { value: 'INTERIOR', label: 'Интерьер' },
];

const CATEGORY_LABELS: Record<GalleryCategory, string> = {
  HAIRCUT: 'Стрижки',
  INTERIOR: 'Интерьер',
};

export function GallerySection({
  items,
  isLoading,
  error,
  onRetry,
}: GallerySectionProps) {
  const [filter, setFilter] = useState<GalleryFilter>('ALL');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const visibleItems = useMemo(() => {
    if (filter === 'ALL') return items;
    return items.filter((item) => item.category === filter);
  }, [items, filter]);

  return (
    <section
      id="gallery"
      className="scroll-mt-24 bg-accent py-16 text-surface lg:py-24"
    >
      <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-10 xl:px-12">
        <Reveal>
          <div className="flex flex-col justify-between gap-5 pb-8 sm:flex-row sm:items-end">
            <div>
              <p className="text-sm font-medium text-white/65">
                Пространство и работы
              </p>
              <h2 className="mt-1.5 text-3xl font-semibold leading-[1.1] tracking-[-0.03em] text-surface sm:text-4xl">
                Галерея
              </h2>
            </div>

            {!error && (
              <SegmentedControl
                value={filter}
                onChange={(nextFilter) => {
                  setFilter(nextFilter);
                  setLightboxIndex(null);
                }}
                options={FILTER_OPTIONS}
                variant="dark"
                ariaLabel="Фильтр галереи"
              />
            )}
          </div>
        </Reveal>

        {isLoading ? (
          <div className="mt-4 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div
                key={idx}
                className="aspect-[4/5] w-full rounded-2xl border border-white/10 bg-white/10"
              />
            ))}
          </div>
        ) : error ? (
          <div className="mt-4 rounded-2xl border border-white/10 bg-white/5 p-8 text-center">
            <p className="text-sm text-white/75">{error}</p>
            <div className="mt-4">
              <Button variant="secondary" size="sm" onClick={onRetry}>
                Повторить
              </Button>
            </div>
          </div>
        ) : visibleItems.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-white/10 bg-white/5 py-12 text-center text-sm text-white/70">
            В этой категории пока нет фотографий.
          </div>
        ) : (
          <div
            key={filter}
            className="animate-fade-in no-scrollbar -mx-4 mt-4 flex snap-x snap-mandatory gap-3.5 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-5 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-4"
          >
            {visibleItems.map((item, idx) => (
              <Reveal
                key={item.id}
                delay={(idx % 4) * 35}
                className="w-[70vw] max-w-[280px] shrink-0 snap-start sm:w-auto sm:max-w-none sm:shrink"
              >
                <button
                  type="button"
                  onClick={() => setLightboxIndex(idx)}
                  className="group relative aspect-[4/5] w-full overflow-hidden rounded-2xl border border-white/10 bg-white/5 text-left shadow-[0_6px_24px_rgba(0,0,0,0.22)] transition-all duration-300 ease-out-expo hover:border-white/25 hover:shadow-[0_16px_40px_rgba(0,0,0,0.38)] active:scale-[0.99] focus:outline-none focus-visible:ring-2 focus-visible:ring-white/35"
                >
                  <SafeImage
                    src={item.imageUrl}
                    alt={item.caption}
                    fallbackSubLabel={CATEGORY_LABELS[item.category]}
                    loading="lazy"
                    wrapperClassName="relative h-full w-full overflow-hidden bg-white/5"
                    className="h-full w-full object-cover transition-transform duration-700 ease-out-expo group-hover:scale-[1.04]"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent p-4 pt-12 text-white opacity-100 transition-opacity duration-300 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-visible:opacity-100">
                    <span className="inline-flex rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-medium text-white/90 backdrop-blur-sm">
                      {CATEGORY_LABELS[item.category]}
                    </span>
                    <p className="mt-1.5 line-clamp-2 text-xs leading-snug sm:text-sm">
                      {item.caption}
                    </p>
                  </div>
                </button>
              </Reveal>
            ))}
          </div>
        )}
      </div>

      <GalleryLightbox
        items={visibleItems}
        activeIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onChangeIndex={setLightboxIndex}
      />
    </section>
  );
}
