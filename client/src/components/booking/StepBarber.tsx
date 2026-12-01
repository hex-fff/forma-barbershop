import { ArrowLeft, ArrowRight, Check, Sparkles } from 'lucide-react';
import {
  DAY_NAMES_SHORT,
  formatCountRu,
} from '../../lib/format';
import type { Barber } from '../../types';
import { Button, Card, SafeImage } from '../ui';

interface StepBarberProps {
  barbers: Barber[];
  selectedServiceIds: number[];
  selectedBarberId: number | null;
  isLoading: boolean;
  error: string | null;
  onRetry: () => void;
  onSelectBarber: (barberId: number | null) => void;
  onBack: () => void;
  onNext: () => void;
}

export function StepBarber({
  barbers,
  selectedServiceIds,
  selectedBarberId,
  isLoading,
  error,
  onRetry,
  onSelectBarber,
  onBack,
  onNext,
}: StepBarberProps) {
  const eligibleBarbers = barbers.filter((barber) =>
    selectedServiceIds.every((serviceId) =>
      barber.services.some((svc) => svc.id === serviceId)
    )
  );

  const filteredOutCount = barbers.length - eligibleBarbers.length;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold tracking-[-0.025em] text-primary">
          Выберите мастера
        </h2>
        <p className="mt-1 text-sm text-secondary">
          Доверьте подбор времени системе или выберите конкретного барбера.
        </p>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div
              key={idx}
              className="skeleton-shimmer h-28 rounded-2xl border border-subtle/80"
            />
          ))}
        </div>
      ) : error ? (
        <Card padding="lg" className="text-center">
          <p className="text-sm text-status-danger-text">{error}</p>
          <div className="mt-4">
            <Button variant="secondary" size="sm" onClick={onRetry}>
              Повторить
            </Button>
          </div>
        </Card>
      ) : (
        <div className="space-y-3">
          <button
            type="button"
            onClick={() => onSelectBarber(null)}
            aria-pressed={selectedBarberId === null}
            className={`flex w-full items-center justify-between gap-4 rounded-2xl border p-5 text-left transition-all duration-200 ease-out-expo active:scale-[0.99] focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 ${
              selectedBarberId === null
                ? 'border-primary bg-surface shadow-[0_6px_24px_rgba(29,29,31,0.06)]'
                : 'border-subtle/80 bg-surface hover:border-strong hover:shadow-[0_4px_16px_rgba(29,29,31,0.04)]'
            }`}
          >
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-muted text-primary">
                <Sparkles className="h-5 w-5 text-brand-warm" />
              </div>
              <div>
                <p className="text-base font-semibold text-primary">
                  Любой свободный мастер
                </p>
                <p className="mt-1 text-sm text-secondary">
                  Подберём самое удобное время среди всех доступных барберов
                </p>
              </div>
            </div>

            <span
              aria-hidden="true"
              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-all duration-200 ease-spring-soft ${
                selectedBarberId === null
                  ? 'scale-105 border-accent bg-accent text-surface'
                  : 'border-strong/70 bg-main text-transparent'
              }`}
            >
              <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
            </span>
          </button>

          {eligibleBarbers.length === 0 ? (
            <Card padding="md" className="text-center text-sm text-secondary">
              К сожалению, один мастер не выполняет весь выбранный набор услуг
              одновременно. Попробуйте разбить визит на два отдельных или изменить
              список услуг.
            </Card>
          ) : (
            eligibleBarbers.map((barber) => {
              const isSelected = selectedBarberId === barber.id;
              const workingDaysText = barber.workingDays
                .map((d) => DAY_NAMES_SHORT[d])
                .filter(Boolean)
                .join(', ');

              return (
                <button
                  key={barber.id}
                  type="button"
                  onClick={() => onSelectBarber(barber.id)}
                  aria-pressed={isSelected}
                  className={`flex w-full items-start justify-between gap-4 rounded-2xl border p-5 text-left transition-all duration-200 ease-out-expo active:scale-[0.99] focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 ${
                    isSelected
                      ? 'border-primary bg-surface shadow-[0_6px_24px_rgba(29,29,31,0.06)]'
                      : 'border-subtle/80 bg-surface hover:border-strong hover:shadow-[0_4px_16px_rgba(29,29,31,0.04)]'
                  }`}
                >
                  <div className="flex min-w-0 items-start gap-4">
                    <SafeImage
                      src={barber.photoUrl}
                      alt={barber.fullName}
                      fallbackSubLabel={barber.fullName}
                      portrait
                      wrapperClassName="h-20 w-16 shrink-0 overflow-hidden rounded-2xl border border-subtle/80 bg-muted"
                      className="h-full w-full object-cover"
                    />

                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-base font-semibold text-primary">
                          {barber.fullName}
                        </span>
                        <span className="rounded-full bg-muted px-2.5 py-0.5 text-[11px] font-medium text-secondary">
                          {barber.position}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-secondary">
                        {barber.rating !== null && (
                          <span className="inline-flex items-center gap-1.5 font-medium tabular-nums text-primary">
                            <span
                              aria-hidden="true"
                              className="h-1.5 w-1.5 rounded-full bg-brand-warm"
                            />
                            {barber.rating.toFixed(1)}
                            <span className="font-normal text-secondary">
                              ·{' '}
                              {formatCountRu(
                                barber.reviewCount,
                                'отзыв',
                                'отзыва',
                                'отзывов'
                              )}
                            </span>
                          </span>
                        )}
                        {workingDaysText && (
                          <span>График: {workingDaysText}</span>
                        )}
                      </div>

                      <p className="line-clamp-2 pt-0.5 text-sm leading-relaxed text-secondary">
                        {barber.bio}
                      </p>
                    </div>
                  </div>

                  <span
                    aria-hidden="true"
                    className={`mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-all duration-200 ease-spring-soft ${
                      isSelected
                        ? 'scale-105 border-accent bg-accent text-surface'
                        : 'border-strong/70 bg-main text-transparent'
                    }`}
                  >
                    <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
                  </span>
                </button>
              );
            })
          )}

          {filteredOutCount > 0 && eligibleBarbers.length > 0 && (
            <p className="px-1 pt-1 text-xs text-secondary">
              Показаны мастера, которые выполняют все выбранные услуги.
            </p>
          )}
        </div>
      )}

      <div className="flex items-center justify-between gap-3 border-t border-subtle/80 pt-5">
        <Button variant="secondary" size="lg" onClick={onBack}>
          <span className="inline-flex items-center gap-2">
            <ArrowLeft className="h-4 w-4" />
            Назад
          </span>
        </Button>
        <Button
          size="lg"
          disabled={eligibleBarbers.length === 0}
          onClick={onNext}
        >
          <span className="inline-flex items-center gap-2">
            Выбрать дату и время
            <ArrowRight className="h-4 w-4" />
          </span>
        </Button>
      </div>
    </div>
  );
}