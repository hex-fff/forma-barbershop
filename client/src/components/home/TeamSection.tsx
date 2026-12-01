import { ArrowRight } from 'lucide-react';
import { DAY_NAMES_SHORT, formatCountRu } from '../../lib/format';
import type { Barber } from '../../types';
import { Button, Card, Reveal, SafeImage } from '../ui';

interface TeamSectionProps {
  barbers: Barber[];
  isLoading: boolean;
  error: string | null;
  onRetry: () => void;
  onSelectBarber: (barber: Barber) => void;
}

export function TeamSection({
  barbers,
  isLoading,
  error,
  onRetry,
  onSelectBarber,
}: TeamSectionProps) {
  return (
    <section
      id="team"
      className="scroll-mt-24 border-y border-subtle/80 bg-surface py-16 lg:py-24"
    >
      <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-10 xl:px-12">
        <Reveal>
          <div className="pb-8">
            <p className="text-sm font-medium text-brand-warm">Команда студии</p>
            <h2 className="mt-1.5 text-3xl font-semibold leading-[1.1] tracking-[-0.03em] text-primary sm:text-4xl">
              Мастера
            </h2>
          </div>
        </Reveal>

        {isLoading ? (
          <div className="mt-4 grid grid-cols-1 gap-8 md:grid-cols-3">
            {Array.from({ length: 3 }).map((_, idx) => (
              <div key={idx} className="space-y-4">
                <div className="skeleton-shimmer aspect-[3/4] w-full rounded-2xl" />
                <div className="skeleton-shimmer h-6 w-40 rounded-lg" />
                <div className="skeleton-shimmer h-10 w-full rounded-lg" />
              </div>
            ))}
          </div>
        ) : error ? (
          <Card padding="lg" className="mt-4 bg-main text-center">
            <p className="text-sm text-secondary">{error}</p>
            <div className="mt-4">
              <Button variant="secondary" size="sm" onClick={onRetry}>
                Повторить
              </Button>
            </div>
          </Card>
        ) : (
          <div className="no-scrollbar -mx-4 mt-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:grid-cols-3 md:gap-8 md:overflow-visible md:px-0 md:pb-0">
            {barbers.map((barber, idx) => {
              const workingDaysText = barber.workingDays
                .map((d) => DAY_NAMES_SHORT[d])
                .filter(Boolean)
                .join(', ');

              const reviewsLabel =
                barber.reviewCount === 0
                  ? 'Пока без отзывов'
                  : formatCountRu(barber.reviewCount, 'отзыв', 'отзыва', 'отзывов');

              return (
                <Reveal
                  key={barber.id}
                  delay={idx * 35}
                  className="flex w-[80vw] max-w-[320px] shrink-0 snap-start md:w-auto md:max-w-none md:shrink"
                >
                  <article className="group flex flex-1 flex-col">
                    <button
                      type="button"
                      onClick={() => onSelectBarber(barber)}
                      className="flex flex-1 flex-col rounded-3xl border border-subtle/80 bg-main/50 p-4 text-left transition-all duration-300 ease-out-expo hover:border-strong/80 hover:bg-surface hover:shadow-[0_12px_32px_rgba(29,29,31,0.06)] active:scale-[0.99] focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/20"
                    >
                      <div className="relative aspect-[3/4] w-full overflow-hidden rounded-2xl bg-muted">
                        <SafeImage
                          src={barber.photoUrl}
                          alt={barber.fullName}
                          fallbackSubLabel={barber.fullName}
                          portrait
                          wrapperClassName="relative h-full w-full overflow-hidden bg-muted"
                          className="h-full w-full object-cover transition-transform duration-700 ease-out-expo group-hover:scale-[1.03]"
                        />

                        <span className="absolute left-3 top-3 rounded-full bg-surface/90 px-3 py-1.5 text-xs font-medium text-primary shadow-sm backdrop-blur-md">
                          {barber.position}
                        </span>

                        {barber.rating !== null && (
                          <span className="absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-surface/90 px-3 py-1.5 text-xs font-semibold tabular-nums text-primary shadow-sm backdrop-blur-md">
                            <span
                              aria-hidden="true"
                              className="h-1.5 w-1.5 rounded-full bg-brand-warm"
                            />
                            {barber.rating.toFixed(1)}
                          </span>
                        )}
                      </div>

                      <div className="mt-5 flex flex-1 flex-col justify-between px-1">
                        <div>
                          <h3 className="text-xl font-semibold tracking-[-0.015em] text-primary">
                            {barber.fullName}
                          </h3>
                          <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-secondary">
                            {barber.bio}
                          </p>
                        </div>

                        <div className="mt-5">
                          <p className="text-xs font-medium text-secondary">
                            {workingDaysText
                              ? `Работает: ${workingDaysText}`
                              : 'График уточняется'}
                          </p>

                          <div className="mt-3 flex items-center justify-between border-t border-subtle/80 pt-3 text-xs">
                            <span className="tabular-nums text-secondary">
                              {reviewsLabel}
                            </span>
                            <span className="inline-flex items-center gap-1 font-semibold text-primary transition-transform duration-200 group-hover:translate-x-0.5">
                              О мастере
                              <ArrowRight className="h-3.5 w-3.5" />
                            </span>
                          </div>
                        </div>
                      </div>
                    </button>
                  </article>
                </Reveal>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}