import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { formatDurationMinutes, formatPrice } from '../../lib/format';
import type { Service } from '../../types';
import { Button, Card, Reveal, SegmentedControl } from '../ui';

interface ServicesSectionProps {
  services: Service[];
  categories: string[];
  isLoading: boolean;
  error: string | null;
  onRetry: () => void;
}

export function ServicesSection({
  services,
  categories,
  isLoading,
  error,
  onRetry,
}: ServicesSectionProps) {
  const [activeCategory, setActiveCategory] = useState<string>('Все');

  const segmentOptions = useMemo(
    () => [
      { value: 'Все', label: 'Все' },
      ...categories.map((cat) => ({ value: cat, label: cat })),
    ],
    [categories]
  );

  const groupedServices = useMemo(() => {
    if (activeCategory !== 'Все') {
      const filtered = services.filter((s) => s.category === activeCategory);
      return [{ category: activeCategory, items: filtered }];
    }

    return categories
      .map((cat) => ({
        category: cat,
        items: services.filter((s) => s.category === cat),
      }))
      .filter((group) => group.items.length > 0);
  }, [services, categories, activeCategory]);

  return (
    <section
      id="services"
      className="scroll-mt-24 border-t border-subtle/80 bg-main py-16 lg:py-24"
    >
      <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-10 xl:px-12">
        <Reveal>
          <div className="flex flex-col justify-between gap-5 pb-8 lg:flex-row lg:items-end">
            <div>
              <p className="text-sm font-medium text-brand-warm">Меню услуг</p>
              <h2 className="mt-1.5 text-3xl font-semibold leading-[1.1] tracking-[-0.03em] text-primary sm:text-4xl">
                Услуги и цены
              </h2>
            </div>

            {!error && segmentOptions.length > 1 && (
              <SegmentedControl
                value={activeCategory}
                onChange={setActiveCategory}
                options={segmentOptions}
                ariaLabel="Категории услуг"
              />
            )}
          </div>
        </Reveal>

        {isLoading ? (
          <div className="overflow-hidden rounded-2xl border border-subtle/80 bg-surface shadow-[0_2px_20px_rgba(29,29,31,0.03)]">
            <div className="divide-y divide-subtle/70">
              {Array.from({ length: 5 }).map((_, idx) => (
                <div
                  key={idx}
                  className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center sm:px-6"
                >
                  <div className="space-y-2">
                    <div className="skeleton-shimmer h-5 w-48 rounded-lg" />
                    <div className="skeleton-shimmer h-4 w-80 max-w-full rounded-lg" />
                  </div>
                  <div className="flex items-center gap-5">
                    <div className="skeleton-shimmer h-4 w-16 rounded-lg" />
                    <div className="skeleton-shimmer h-5 w-20 rounded-lg" />
                    <div className="skeleton-shimmer h-9 w-28 rounded-full" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : error ? (
          <Card padding="lg" className="text-center">
            <p className="text-sm text-secondary">{error}</p>
            <div className="mt-4">
              <Button variant="secondary" size="sm" onClick={onRetry}>
                Повторить
              </Button>
            </div>
          </Card>
        ) : groupedServices.length === 0 ? (
          <div className="rounded-2xl border border-subtle/80 bg-surface py-12 text-center text-sm text-secondary">
            В выбранной категории пока нет активных услуг.
          </div>
        ) : (
          <div key={activeCategory} className="animate-fade-in space-y-10">
            {groupedServices.map((group) => (
              <div key={group.category}>
                {activeCategory === 'Все' && (
                  <div className="mb-3 flex items-center justify-between px-1">
                    <h3 className="text-sm font-semibold text-primary">
                      {group.category}
                    </h3>
                    <span className="text-xs tabular-nums text-secondary">
                      {group.items.length}
                    </span>
                  </div>
                )}

                <div className="overflow-hidden rounded-2xl border border-subtle/80 bg-surface shadow-[0_2px_20px_rgba(29,29,31,0.03)]">
                  <div className="divide-y divide-subtle/70">
                    {group.items.map((service) => (
                      <div
                        key={service.id}
                        className="group flex flex-col justify-between gap-4 px-5 py-5 transition-colors duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-muted/55 sm:flex-row sm:items-center sm:px-6"
                      >
                        <div className="min-w-0 max-w-2xl">
                          <h4 className="text-base font-semibold text-primary transition-transform duration-500 ease-out-expo sm:text-[17px] sm:group-hover:translate-x-0.5">
                            {service.name}
                          </h4>
                          {service.description && (
                            <p className="mt-1 text-sm leading-relaxed text-secondary">
                              {service.description}
                            </p>
                          )}
                        </div>

                        <div className="flex shrink-0 items-center justify-between gap-4 sm:justify-end sm:gap-6">
                          <span className="text-xs font-medium tabular-nums text-secondary sm:text-sm">
                            {formatDurationMinutes(service.durationMinutes)}
                          </span>
                          <span className="min-w-[82px] text-right text-base font-semibold tabular-nums text-primary sm:text-[17px]">
                            {formatPrice(service.price)}
                          </span>
                          <Link to={`/booking?serviceId=${service.id}`}>
                            <Button
                              variant="secondary"
                              size="sm"
                              className="!transition-[background-color,color,border-color,box-shadow,transform] !duration-500 !ease-[cubic-bezier(0.22,1,0.36,1)] sm:group-hover:border-accent sm:group-hover:bg-accent sm:group-hover:text-surface sm:group-hover:shadow-[0_6px_20px_rgba(29,29,31,0.14)]"
                            >
                              Записаться
                            </Button>
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
