import { CalendarPlus, Check, Clock, Copy, MapPin } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { downloadAppointmentIcs } from '../../lib/calendar';
import {
  formatDurationMinutes,
  formatIsoDateDayMonth,
  formatIsoDateWeekdayRussian,
  formatPrice,
} from '../../lib/format';
import type { Appointment } from '../../types';
import { Button, Card, SafeImage } from '../ui';

interface BookingSuccessViewProps {
  appointment: Appointment;
}

const SALON_ADDRESS = 'Москва, Малая Бронная, 18';

export function BookingSuccessView({ appointment }: BookingSuccessViewProps) {
  const { user } = useAuth();
  const toast = useToast();
  const [addressCopied, setAddressCopied] = useState(false);

  const handleDownloadIcs = () => {
    downloadAppointmentIcs(appointment);
    toast.success('Событие сохранено в файл для календаря');
  };

  const handleCopyAddress = async () => {
    try {
      await navigator.clipboard.writeText(SALON_ADDRESS);
      setAddressCopied(true);
      toast.success('Адрес скопирован');
      window.setTimeout(() => setAddressCopied(false), 2200);
    } catch {
      toast.info(SALON_ADDRESS);
    }
  };

  return (
    <div className="animate-modal-in mx-auto max-w-2xl py-4">
      <Card padding="lg" className="text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-status-success-bg text-status-success-text shadow-sm">
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            className="h-8 w-8"
          >
            <path
              d="M5 12.5l4.5 4.5L19 7.5"
              strokeWidth={2.5}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="animate-draw-check"
            />
          </svg>
        </div>

        <h1 className="mt-5 text-3xl font-semibold tracking-[-0.03em] text-primary sm:text-4xl">
          Вы записаны!
        </h1>

        <p className="mx-auto mt-3 max-w-lg text-base leading-relaxed text-secondary">
          Ждём вас{' '}
          <strong className="font-semibold text-primary">
            {formatIsoDateDayMonth(appointment.date)} в {appointment.startTime}
          </strong>
          . Мастер{' '}
          <strong className="font-semibold text-primary">
            {appointment.barber.fullName}
          </strong>{' '}
          будет готов к вашему приходу.
        </p>

        {appointment.wasAnyBarber && (
          <p className="mt-2 inline-flex rounded-full bg-muted px-3.5 py-1 text-xs font-medium text-secondary">
            Мы подобрали свободного мастера специально под выбранное время
          </p>
        )}

        <div className="mt-8 space-y-4 rounded-2xl border border-subtle/80 bg-main p-5 text-left sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-subtle/70 pb-4">
            <div>
              <p className="text-xs font-medium text-secondary">Дата и время</p>
              <p className="mt-0.5 text-sm font-semibold text-primary sm:text-base">
                {formatIsoDateWeekdayRussian(appointment.date)}
              </p>
              <p className="mt-0.5 inline-flex items-center gap-1.5 text-sm tabular-nums text-secondary">
                <Clock className="h-3.5 w-3.5" />
                {appointment.startTime} — {appointment.endTime} ·{' '}
                {formatDurationMinutes(appointment.totalDuration)}
              </p>
            </div>

            <span className="inline-flex items-center gap-1.5 rounded-full bg-status-info-bg px-3 py-1 text-xs font-medium text-status-info-text">
              <span className="h-1.5 w-1.5 rounded-full bg-status-info-text" />
              Подтверждена
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-subtle/70 pb-4">
            <div className="flex items-center gap-4">
              <SafeImage
                src={appointment.barber.photoUrl}
                alt={appointment.barber.fullName}
                fallbackSubLabel={appointment.barber.fullName}
                portrait
                wrapperClassName="h-16 w-12 shrink-0 overflow-hidden rounded-xl border border-subtle/80 bg-muted"
                className="h-full w-full object-cover"
              />
              <div>
                <p className="font-semibold text-primary">
                  {appointment.barber.fullName}
                </p>
                <p className="text-xs text-secondary">
                  {appointment.barber.position}
                </p>
                <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-secondary">
                  <MapPin className="h-3.5 w-3.5 text-brand-warm" />
                  {SALON_ADDRESS}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => void handleCopyAddress()}
              className="inline-flex items-center gap-1.5 rounded-full border border-subtle bg-surface px-3 py-1.5 text-xs font-medium text-secondary transition-colors hover:border-strong hover:text-primary active:scale-[0.98]"
            >
              {addressCopied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-status-success-text" />
                  <span className="text-status-success-text">Скопировано</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Скопировать адрес</span>
                </>
              )}
            </button>
          </div>

          <div>
            <ul className="space-y-2">
              {appointment.services.map((svc) => (
                <li
                  key={svc.id}
                  className="flex items-baseline justify-between gap-4 text-sm"
                >
                  <span className="text-primary">{svc.name}</span>
                  <span className="shrink-0 font-medium tabular-nums text-primary">
                    {formatPrice(svc.priceAtBooking)}
                  </span>
                </li>
              ))}
            </ul>

            {appointment.notes && (
              <p className="mt-3 text-xs text-secondary">
                Пожелания: {appointment.notes}
              </p>
            )}

            <div className="mt-4 flex items-baseline justify-between border-t border-subtle/80 pt-3">
              <span className="text-sm text-secondary">Итого к оплате в студии</span>
              <span className="text-xl font-semibold tabular-nums text-primary">
                {formatPrice(appointment.totalPrice)}
              </span>
            </div>
          </div>
        </div>

        <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:justify-center">
          <Button size="lg" onClick={handleDownloadIcs}>
            <span className="inline-flex items-center gap-2">
              <CalendarPlus className="h-4 w-4" />
              Добавить в календарь
            </span>
          </Button>

          {user ? (
            <Link to="/profile">
              <Button variant="secondary" size="lg" fullWidth>
                Мои записи
              </Button>
            </Link>
          ) : (
            <Link to="/register">
              <Button variant="secondary" size="lg" fullWidth>
                Создать аккаунт, чтобы управлять записью
              </Button>
            </Link>
          )}

          <Link to="/">
            <Button variant="ghost" size="lg" fullWidth>
              Вернуться на главную
            </Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}