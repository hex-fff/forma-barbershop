import { ArrowRight, ArrowUpRight, Info } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch } from '../../lib/api';
import {
  DAY_NAMES_SHORT,
  formatCountRu,
  formatDurationMinutes,
  formatPrice,
  formatTimestampRussian,
} from '../../lib/format';
import type { Barber, BarberDetails } from '../../types';
import { Button, Modal, SafeImage, Spinner } from '../ui';

interface BarberProfileModalProps {
  barberId: number | null;
  initialBarber?: Barber | null;
  allowInactive?: boolean;
  onClose: () => void;
}

function toDativeFirstName(fullName: string): string {
  const first = fullName.trim().split(/\s+/)[0] ?? '';
  if (!first) return 'мастеру';
  if (first.endsWith('й') || first.endsWith('ь')) {
    return `${first.slice(0, -1)}ю`;
  }
  if (first.endsWith('а') || first.endsWith('я')) {
    return `${first.slice(0, -1)}е`;
  }
  return `${first}у`;
}

export function BarberProfileModal({
  barberId,
  initialBarber,
  allowInactive = false,
  onClose,
}: BarberProfileModalProps) {
  const [details, setDetails] = useState<BarberDetails | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (barberId === null) {
      setDetails(null);
      setError(null);
      return;
    }

    let active = true;
    setIsLoading(true);
    setError(null);

    const qs = allowInactive ? '?includeInactive=true' : '';
    apiFetch<{ barber: BarberDetails }>(`/api/barbers/${barberId}${qs}`, {
      skipAuthEvent: true,
    })
      .then((res) => {
        if (active) setDetails(res.barber);
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : 'Не удалось загрузить профиль мастера'
          );
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [barberId, allowInactive]);

  const title = details?.fullName ?? initialBarber?.fullName ?? 'Профиль мастера';
  const subtitle = details?.position ?? initialBarber?.position;
  const isBarberActive = details?.isActive ?? true;

  return (
    <Modal
      isOpen={barberId !== null}
      onClose={onClose}
      title={title}
      subtitle={subtitle}
      maxWidthClass="max-w-2xl"
    >
      {isLoading ? (
        <div className="flex flex-col items-center justify-center gap-3 py-12 text-secondary">
          <Spinner size="md" className="text-primary" />
          <span className="text-xs font-medium">Загрузка профиля...</span>
        </div>
      ) : error ? (
        <div className="py-8 text-center">
          <p className="text-sm text-status-danger-text">{error}</p>
          <div className="mt-4">
            <Button variant="secondary" size="sm" onClick={onClose}>
              Закрыть
            </Button>
          </div>
        </div>
      ) : details ? (
        <div className="space-y-7">
          {!isBarberActive && (
            <div className="flex items-center gap-2.5 rounded-2xl border border-subtle/80 bg-muted/80 px-4 py-3 text-sm text-secondary">
              <Info className="h-4 w-4 shrink-0 text-brand-warm" />
              <span>Мастер временно не ведёт онлайн-запись</span>
            </div>
          )}

          <div className="flex flex-col gap-5 sm:flex-row">
            <SafeImage
              src={details.photoUrl}
              alt={details.fullName}
              fallbackSubLabel={details.fullName}
              portrait
              wrapperClassName="aspect-[3/4] w-28 shrink-0 overflow-hidden rounded-2xl border border-subtle/80 bg-muted sm:w-32"
              className="h-full w-full object-cover"
            />
            <div className="flex-1 space-y-3">
              <div className="flex flex-wrap items-center gap-3">
                {details.rating !== null ? (
                  <span className="inline-flex items-center gap-2 rounded-full bg-muted px-3 py-1 text-xs font-semibold tabular-nums text-primary">
                    <span
                      aria-hidden="true"
                      className="h-1.5 w-1.5 rounded-full bg-brand-warm"
                    />
                    {details.rating.toFixed(1)}
                    <span className="font-normal text-secondary">
                      · {formatCountRu(details.reviewCount, 'отзыв', 'отзыва', 'отзывов')}
                    </span>
                  </span>
                ) : (
                  <span className="rounded-full bg-muted px-3 py-1 text-xs text-secondary">
                    Пока без оценок
                  </span>
                )}
              </div>
              <p className="text-sm leading-relaxed text-secondary">
                {details.bio}
              </p>
            </div>
          </div>

          <div>
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-primary">
                Выполняемые услуги ({details.services.length})
              </h3>
              {isBarberActive && (
                <span className="text-xs text-secondary">
                  Нажмите на услугу для быстрой записи
                </span>
              )}
            </div>
            <div className="overflow-hidden rounded-2xl border border-subtle/80 bg-main/40">
              <div className="divide-y divide-subtle/70">
                {details.services.map((service) =>
                  isBarberActive ? (
                    <Link
                      key={service.id}
                      to={`/booking?barberId=${details.id}&serviceId=${service.id}`}
                      onClick={onClose}
                      className="group flex items-center justify-between gap-4 px-4 py-3 text-sm transition-colors hover:bg-muted/70"
                    >
                      <span className="font-medium text-primary transition-colors group-hover:text-accent">
                        {service.name}
                      </span>
                      <div className="flex shrink-0 items-center gap-3 tabular-nums">
                        <span className="text-xs text-secondary">
                          {formatDurationMinutes(service.durationMinutes)}
                        </span>
                        <span className="min-w-[70px] text-right font-semibold text-primary">
                          {formatPrice(service.price)}
                        </span>
                        <ArrowRight className="h-3.5 w-3.5 text-secondary transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-primary" />
                      </div>
                    </Link>
                  ) : (
                    <div
                      key={service.id}
                      className="flex items-center justify-between gap-4 px-4 py-3 text-sm"
                    >
                      <span className="font-medium text-primary/80">
                        {service.name}
                      </span>
                      <div className="flex shrink-0 items-center gap-3 tabular-nums">
                        <span className="text-xs text-secondary">
                          {formatDurationMinutes(service.durationMinutes)}
                        </span>
                        <span className="min-w-[70px] text-right font-semibold text-primary/80">
                          {formatPrice(service.price)}
                        </span>
                      </div>
                    </div>
                  )
                )}
              </div>
            </div>
          </div>

          <div>
            <h3 className="mb-3 text-sm font-semibold text-primary">
              График работы
            </h3>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-7">
              {details.schedules.map((sch) => (
                <div
                  key={sch.dayOfWeek}
                  className={`rounded-xl border px-2 py-2.5 text-center ${
                    sch.isWorking
                      ? 'border-subtle/80 bg-main/70'
                      : 'border-subtle/50 bg-surface opacity-50'
                  }`}
                >
                  <p className="text-xs font-semibold text-primary">
                    {DAY_NAMES_SHORT[sch.dayOfWeek]}
                  </p>
                  <p className="mt-1 text-[11px] tabular-nums text-secondary">
                    {sch.isWorking
                      ? `${sch.startTime}–${sch.endTime}`
                      : 'Выходной'}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h3 className="mb-3 text-sm font-semibold text-primary">
              Отзывы гостей ({details.reviews.length})
            </h3>
            {details.reviews.length === 0 ? (
              <p className="rounded-2xl border border-subtle/80 bg-main/60 px-4 py-4 text-sm text-secondary">
                Пока нет отзывов — вы можете стать первым.
              </p>
            ) : (
              <div className="space-y-3">
                {details.reviews.map((review) => (
                  <div
                    key={review.id}
                    className="space-y-2 rounded-2xl border border-subtle/70 bg-main/50 p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-primary">
                        {review.clientName}
                      </span>
                      <div className="flex items-center gap-2.5 text-xs tabular-nums text-secondary">
                        <span className="font-medium text-primary">
                          {review.rating} / 5
                        </span>
                        <span aria-hidden="true" className="text-subtle">
                          ·
                        </span>
                        <span>{formatTimestampRussian(review.createdAt)}</span>
                      </div>
                    </div>
                    <p className="text-sm leading-relaxed text-secondary">
                      {review.comment}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {isBarberActive && (
            <div className="border-t border-subtle/80 pt-4">
              <Link to={`/booking?barberId=${details.id}`} onClick={onClose}>
                <Button fullWidth size="lg">
                  <span className="inline-flex items-center gap-2">
                    Записаться к {toDativeFirstName(details.fullName)}
                    <ArrowUpRight className="h-4 w-4" />
                  </span>
                </Button>
              </Link>
            </div>
          )}
        </div>
      ) : null}
    </Modal>
  );
}
