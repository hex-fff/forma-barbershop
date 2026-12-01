import { ArrowRight, Check } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  formatDurationMinutes,
  formatPrice,
} from '../../lib/format';
import type { Barber, Service } from '../../types';
import { Button, Card, SegmentedControl } from '../ui';

interface StepServicesProps {
  services: Service[];
  categories: string[];
  selectedServiceIds: number[];
  contextBarber?: Barber | null;
  isLoading: boolean;
  error: string | null;
  onRetry: () => void;
  onToggleService: (serviceId: number) => void;
  onNext: () => void;
}

export function StepServices({
  services,
  categories,
  selectedServiceIds,
  contextBarber = null,
  isLoading,
  error,
  onRetry,
  onToggleService,
  onNext,
}: StepServicesProps) {
  const [activeCategory, setActiveCategory] = useState<string>('Все');

  const categoryOptions = useMemo(
    () => [
      { value: 'Все', label: 'Все' },
      ...categories.map((cat) => ({ value: cat, label: cat })),
    ],
    [categories]
  );

  const visibleServices = useMemo(() => {
    if (activeCategory === 'Все') return services;
    return services.filter((s) => s.category === activeCategory);
  }, [services, activeCategory]);

  const selectedSet = useMemo(
    () => new Set(selectedServiceIds),
    [selectedServiceIds]
  );

  const contextBarberServiceSet = useMemo(() => {
    if (!contextBarber) return null;
    return new Set(contextBarber.services.map((s) => s.id));
  }, [contextBarber]);

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <div>
          <h2 className="text-2xl font-semibold tracking-[-0.025em] text-primary">
            Выберите услуги
          </h2>
          <p className="mt-1 text-sm text-secondary">
            Можно отметить одну или сразу несколько позиций — время рассчитается
            автоматически.
          </p>
        </div>

        {!error && categoryOptions.length > 1 && (
          <SegmentedControl
            value={activeCategory}
            onChange={setActiveCategory}
            options={categoryOptions}
            ariaLabel="Фильтр категорий услуг"
          />
        )}
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className="skeleton-shimmer h-24 rounded-2xl border border-subtle/80"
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
      ) : visibleServices.length === 0 ? (
        <Card padding="lg" className="text-center text-sm text-secondary">
          В этой категории пока нет доступных услуг.
        </Card>
      ) : (
        <div key={activeCategory} className="animate-fade-in space-y-3">
          {visibleServices.map((service) => {
            const isSelected = selectedSet.has(service.id);
            const unsupportedByContextBarber =
              contextBarberServiceSet !== null &&
              !contextBarberServiceSet.has(service.id);

            return (
              <button
                key={service.id}
                type="button"
                onClick={() => onToggleService(service.id)}
                aria-pressed={isSelected}
                className={`group flex w-full items-start justify-between gap-4 rounded-2xl border p-5 text-left transition-all duration-200 ease-out-expo active:scale-[0.99] focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 ${
                  isSelected
                    ? 'border-primary bg-surface shadow-[0_6px_24px_rgba(29,29,31,0.06)]'
                    : 'border-subtle/80 bg-surface hover:border-strong hover:shadow-[0_4px_16px_rgba(29,29,31,0.04)]'
                }`}
              >
                <div className="flex min-w-0 items-start gap-4">
                  <span
                    aria-hidden="true"
                    className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-all duration-200 ease-spring-soft ${
                      isSelected
                        ? 'scale-105 border-accent bg-accent text-surface'
                        : 'border-strong/70 bg-main text-transparent group-hover:border-primary/50'
                    }`}
                  >
                    <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
                  </span>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-base font-semibold text-primary">
                        {service.name}
                      </span>
                      {activeCategory === 'Все' && (
                        <span className="rounded-full bg-muted px-2.5 py-0.5 text-[11px] font-medium text-secondary">
                          {service.category}
                        </span>
                      )}
                    </div>
                    {service.description && (
                      <p className="mt-1 text-sm leading-relaxed text-secondary">
                        {service.description}
                      </p>
                    )}
                    {unsupportedByContextBarber && (
                      <p className="mt-1.5 text-xs text-brand-warm">
                        Выполняют другие мастера — подберём свободного специалиста
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 flex-col items-end gap-1 text-right tabular-nums">
                  <span className="text-base font-semibold text-primary">
                    {formatPrice(service.price)}
                  </span>
                  <span className="text-xs text-secondary">
                    {formatDurationMinutes(service.durationMinutes)}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}

      <div className="flex items-center justify-end border-t border-subtle/80 pt-5">
        <Button
          size="lg"
          disabled={selectedServiceIds.length === 0}
          onClick={onNext}
        >
          <span className="inline-flex items-center gap-2">
            Выбрать мастера
            <ArrowRight className="h-4 w-4" />
          </span>
        </Button>
      </div>
    </div>
  );
}