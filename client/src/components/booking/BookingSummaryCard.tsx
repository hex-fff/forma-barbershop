import {
  ArrowRight,
  Calendar,
  CalendarCheck2,
  Clock,
  CreditCard,
  MapPin,
  Phone,
  Scissors,
  Sparkles,
} from 'lucide-react';
import {
  formatCountRu,
  formatDuration,
  formatIsoDateDayMonth,
  formatPrice,
} from '../../lib/format';
import type { AvailableSlot, Barber, Service } from '../../types';
import { Button, Card } from '../ui';
import type { BookingStepNumber } from './BookingStepper';

interface BookingSummaryCardProps {
  step: BookingStepNumber;
  selectedServices: Service[];
  selectedBarber: Barber | null;
  hasChosenBarberStep: boolean;
  selectedDate: string | null;
  selectedSlot: AvailableSlot | null;
  actionLabel?: string;
  actionDisabled?: boolean;
  onAction?: () => void;
}

export function BookingSummaryCard({
  step,
  selectedServices,
  selectedBarber,
  hasChosenBarberStep,
  selectedDate,
  selectedSlot,
  actionLabel,
  actionDisabled = false,
  onAction,
}: BookingSummaryCardProps) {
  const totalPrice = selectedServices.reduce((sum, s) => sum + s.price, 0);
  const totalDuration = selectedServices.reduce(
    (sum, s) => sum + s.durationMinutes,
    0
  );

  if (step === 4) {
    return (
      <aside className="hidden lg:block">
        <div className="sticky top-24">
          <Card padding="lg" className="space-y-5">
            <div className="border-b border-subtle/80 pb-4">
              <p className="text-xs font-medium text-brand-warm">
                Полезная информация
              </p>
              <h2 className="mt-1 text-xl font-semibold tracking-[-0.02em] text-primary">
                Перед визитом
              </h2>
            </div>

            <ul className="space-y-4 text-sm">
              <li className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-warm" />
                <div>
                  <p className="font-medium text-primary">
                    Москва, Малая Бронная, 18
                  </p>
                  <p className="text-xs text-secondary">
                    Вход со двора, спокойная кофе-зона для гостей
                  </p>
                </div>
              </li>

              <li className="flex items-start gap-3">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-brand-warm" />
                <div>
                  <p className="font-medium tabular-nums text-primary">
                    Ежедневно с 10:00 до 20:00
                  </p>
                  <p className="text-xs text-secondary">
                    Будем рады видеть вас за 5–10 минут до начала
                  </p>
                </div>
              </li>

              <li className="flex items-start gap-3">
                <CreditCard className="mt-0.5 h-4 w-4 shrink-0 text-brand-warm" />
                <p className="text-secondary">
                  Оплата после стрижки — картой или наличными
                </p>
              </li>

              <li className="flex items-start gap-3">
                <CalendarCheck2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-warm" />
                <p className="text-secondary">
                  Бесплатная отмена в личном кабинете в два клика
                </p>
              </li>

              <li className="flex items-start gap-3 border-t border-subtle/70 pt-4">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-brand-warm" />
                <div>
                  <p className="text-xs text-secondary">Телефон студии</p>
                  <a
                    href="tel:+74950001818"
                    className="font-semibold tabular-nums text-primary hover:underline"
                  >
                    +7 (495) 000-18-18
                  </a>
                </div>
              </li>
            </ul>
          </Card>
        </div>
      </aside>
    );
  }

  return (
    <>
      <aside className="hidden lg:block">
        <div className="sticky top-24">
          <Card padding="lg" className="space-y-5">
            <div className="border-b border-subtle/80 pb-4">
              <p className="text-xs font-medium text-brand-warm">Детали записи</p>
              <h2 className="mt-1 text-xl font-semibold tracking-[-0.02em] text-primary">
                Ваш визит
              </h2>
            </div>

            <div className="space-y-2.5">
              <p className="text-xs font-medium text-secondary">Услуги</p>
              {selectedServices.length === 0 ? (
                <p className="text-sm text-secondary/75">
                  Выберите одну или несколько услуг слева
                </p>
              ) : (
                <ul className="space-y-2">
                  {selectedServices.map((svc) => (
                    <li
                      key={svc.id}
                      className="flex items-start justify-between gap-3 text-sm"
                    >
                      <span className="text-primary">{svc.name}</span>
                      <span className="shrink-0 font-medium tabular-nums text-primary">
                        {formatPrice(svc.price)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="border-t border-subtle/70 pt-4">
              <p className="text-xs font-medium text-secondary">Мастер</p>
              <div className="mt-1.5 flex items-center gap-2 text-sm text-primary">
                {selectedBarber ? (
                  <>
                    <Scissors className="h-3.5 w-3.5 shrink-0 text-brand-warm" />
                    <span className="font-medium">{selectedBarber.fullName}</span>
                  </>
                ) : hasChosenBarberStep ? (
                  <>
                    <Sparkles className="h-3.5 w-3.5 shrink-0 text-brand-warm" />
                    <span className="font-medium">Любой свободный мастер</span>
                  </>
                ) : (
                  <span className="text-secondary/75">Ещё не выбран</span>
                )}
              </div>
            </div>

            <div className="border-t border-subtle/70 pt-4">
              <p className="text-xs font-medium text-secondary">Дата и время</p>
              {selectedDate && selectedSlot ? (
                <div className="mt-1.5 space-y-1 text-sm text-primary">
                  <p className="flex items-center gap-2 font-medium">
                    <Calendar className="h-3.5 w-3.5 shrink-0 text-brand-warm" />
                    <span>{formatIsoDateDayMonth(selectedDate)}</span>
                  </p>
                  <p className="flex items-center gap-2 tabular-nums text-secondary">
                    <Clock className="h-3.5 w-3.5 shrink-0" />
                    <span>
                      {selectedSlot.time} — {selectedSlot.endTime}
                    </span>
                  </p>
                </div>
              ) : selectedDate ? (
                <p className="mt-1.5 text-sm text-secondary">
                  {formatIsoDateDayMonth(selectedDate)} · выберите время
                </p>
              ) : (
                <p className="mt-1.5 text-sm text-secondary/75">
                  Ещё не выбраны
                </p>
              )}
            </div>

            <div className="border-t border-subtle/80 pt-4">
              {selectedServices.length > 0 ? (
                <div className="flex items-end justify-between gap-3">
                  <div>
                    <p className="text-xs tabular-nums text-secondary">
                      {formatCountRu(
                        selectedServices.length,
                        'услуга',
                        'услуги',
                        'услуг'
                      )}{' '}
                      · {formatDuration(totalDuration)}
                    </p>
                    <p className="mt-0.5 text-xs text-secondary">
                      Оплата после визита
                    </p>
                  </div>
                  <p className="text-2xl font-semibold tabular-nums text-primary">
                    {formatPrice(totalPrice)}
                  </p>
                </div>
              ) : (
                <div className="flex items-center gap-2 text-xs text-secondary">
                  <MapPin className="h-3.5 w-3.5 shrink-0" />
                  <span>Москва, Малая Бронная, 18</span>
                </div>
              )}
            </div>

            {actionLabel && onAction && (
              <div className="pt-1">
                <Button
                  fullWidth
                  size="lg"
                  disabled={actionDisabled}
                  onClick={onAction}
                >
                  <span className="inline-flex items-center gap-2">
                    {actionLabel}
                    <ArrowRight className="h-4 w-4" />
                  </span>
                </Button>
              </div>
            )}
          </Card>
        </div>
      </aside>

      {selectedServices.length > 0 && (
        <div className="animate-bar-in fixed inset-x-0 bottom-0 z-30 border-t border-subtle/80 bg-surface/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 shadow-[0_-8px_24px_rgba(29,29,31,0.08)] backdrop-blur-xl lg:hidden">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate text-xs font-medium tabular-nums text-secondary">
                {formatCountRu(
                  selectedServices.length,
                  'услуга',
                  'услуги',
                  'услуг'
                )}{' '}
                · {formatDuration(totalDuration)}
              </p>
              <p className="truncate text-base font-semibold tabular-nums text-primary">
                {formatPrice(totalPrice)}
                {selectedSlot ? ` · ${selectedSlot.time}` : ''}
              </p>
            </div>

            {actionLabel && onAction && (
              <Button
                size="md"
                disabled={actionDisabled}
                onClick={onAction}
                className="shrink-0"
              >
                <span className="inline-flex items-center gap-1.5">
                  {actionLabel}
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </Button>
            )}
          </div>
        </div>
      )}
    </>
  );
}
