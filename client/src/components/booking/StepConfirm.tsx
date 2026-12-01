import { ArrowLeft, Calendar, Check, Clock, Sparkles, UserCheck } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  formatDurationMinutes,
  formatIsoDateWeekdayRussian,
  formatPhoneDisplay,
  formatPrice,
} from '../../lib/format';
import type { AvailableSlot, Barber, Service } from '../../types';
import {
  Button,
  Card,
  Input,
  PhoneInput,
  SafeImage,
  isPhoneComplete,
} from '../ui';
import type { BookingStepNumber } from './BookingStepper';

interface StepConfirmProps {
  selectedServices: Service[];
  selectedBarber: Barber | null;
  selectedDate: string;
  selectedSlot: AvailableSlot;
  notes: string;
  submitting: boolean;
  onChangeNotes: (notes: string) => void;
  onGoToStep: (step: BookingStepNumber) => void;
  onSaveDraftBeforeAuth: () => void;
  onSubmit: (payload: { clientName?: string; clientPhone?: string }) => void;
}

export function StepConfirm({
  selectedServices,
  selectedBarber,
  selectedDate,
  selectedSlot,
  notes,
  submitting,
  onChangeNotes,
  onGoToStep,
  onSaveDraftBeforeAuth,
  onSubmit,
}: StepConfirmProps) {
  const { user } = useAuth();
  const location = useLocation();

  const [guestName, setGuestName] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const totalPrice = selectedServices.reduce((sum, s) => sum + s.price, 0);
  const totalDuration = selectedServices.reduce(
    (sum, s) => sum + s.durationMinutes,
    0
  );

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();

    if (user) {
      onSubmit({});
      return;
    }

    const errors: Record<string, string> = {};
    if (guestName.trim().length < 2) {
      errors.clientName = 'Укажите ваше имя (минимум 2 символа)';
    }
    if (!isPhoneComplete(guestPhone)) {
      errors.clientPhone =
        'Введите полный номер телефона в формате +7 (999) 000-00-00';
    }

    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    onSubmit({
      clientName: guestName.trim(),
      clientPhone: guestPhone,
    });
  };

  return (
    <form
      onSubmit={handleFormSubmit}
      className="space-y-6"
      noValidate
    >
      <div>
        <h2 className="text-2xl font-semibold tracking-[-0.025em] text-primary">
          Проверьте детали визита
        </h2>
        <p className="mt-1 text-sm text-secondary">
          Все параметры записи можно поправить в один клик перед подтверждением.
        </p>
      </div>

      <Card padding="md" className="space-y-5">
        <div className="flex items-start justify-between gap-4 border-b border-subtle/70 pb-4">
          <div className="flex items-start gap-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-muted text-primary">
              <Calendar className="h-4 w-4 text-brand-warm" />
            </div>
            <div>
              <p className="text-xs font-medium text-secondary">Дата и время</p>
              <p className="mt-0.5 text-base font-semibold text-primary">
                {formatIsoDateWeekdayRussian(selectedDate)}
              </p>
              <p className="mt-0.5 inline-flex items-center gap-1.5 text-sm tabular-nums text-secondary">
                <Clock className="h-3.5 w-3.5" />
                {selectedSlot.time} — {selectedSlot.endTime} ·{' '}
                {formatDurationMinutes(totalDuration)}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onGoToStep(3)}
            className="text-xs font-semibold text-secondary underline-offset-4 transition-colors hover:text-primary hover:underline"
          >
            Изменить
          </button>
        </div>

        <div className="flex items-start justify-between gap-4 border-b border-subtle/70 pb-4">
          <div className="flex items-center gap-3.5">
            {selectedBarber ? (
              <SafeImage
                src={selectedBarber.photoUrl}
                alt={selectedBarber.fullName}
                fallbackSubLabel={selectedBarber.fullName}
                portrait
                wrapperClassName="h-12 w-10 shrink-0 overflow-hidden rounded-xl border border-subtle/80 bg-muted"
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-muted text-brand-warm">
                <Sparkles className="h-4 w-4" />
              </div>
            )}

            <div>
              <p className="text-xs font-medium text-secondary">Мастер</p>
              {selectedBarber ? (
                <>
                  <p className="mt-0.5 text-base font-semibold text-primary">
                    {selectedBarber.fullName}
                  </p>
                  <p className="text-xs text-secondary">
                    {selectedBarber.position}
                  </p>
                </>
              ) : (
                <>
                  <p className="mt-0.5 text-base font-semibold text-primary">
                    Любой свободный мастер
                  </p>
                  <p className="text-xs text-secondary">
                    Назначим автоматически сразу после подтверждения
                  </p>
                </>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onGoToStep(2)}
            className="text-xs font-semibold text-secondary underline-offset-4 transition-colors hover:text-primary hover:underline"
          >
            Изменить
          </button>
        </div>

        <div>
          <div className="flex items-center justify-between gap-4">
            <p className="text-xs font-medium text-secondary">Выбранные услуги</p>
            <button
              type="button"
              onClick={() => onGoToStep(1)}
              className="text-xs font-semibold text-secondary underline-offset-4 transition-colors hover:text-primary hover:underline"
            >
              Изменить
            </button>
          </div>

          <ul className="mt-3 space-y-2.5">
            {selectedServices.map((svc) => (
              <li
                key={svc.id}
                className="flex items-baseline justify-between gap-4 text-sm"
              >
                <span className="text-primary">{svc.name}</span>
                <span className="shrink-0 font-medium tabular-nums text-primary">
                  {formatPrice(svc.price)}
                </span>
              </li>
            ))}
          </ul>

          <div className="mt-4 flex items-baseline justify-between border-t border-subtle/80 pt-4">
            <span className="text-sm font-medium text-secondary">
              Итого к оплате в студии
            </span>
            <span className="text-2xl font-semibold tabular-nums text-primary">
              {formatPrice(totalPrice)}
            </span>
          </div>
        </div>
      </Card>

      <Card padding="md" className="space-y-4">
        {user ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-primary">
                <UserCheck className="h-4 w-4 text-status-success-text" />
                <span>Ваши контакты</span>
              </div>
              <span className="rounded-full bg-status-success-bg px-2.5 py-0.5 text-[11px] font-medium text-status-success-text">
                Данные из вашего профиля
              </span>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <Input label="Имя" value={user.name} disabled readOnly />
              <Input
                label="Телефон"
                value={formatPhoneDisplay(user.phone)}
                disabled
                readOnly
              />
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-semibold text-primary">
                Контактные данные
              </h3>
              <Link
                to="/login"
                state={{ from: location }}
                onClick={onSaveDraftBeforeAuth}
                className="text-xs font-semibold text-brand-warm underline-offset-4 hover:underline"
              >
                Уже есть аккаунт? Войти →
              </Link>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Ваше имя"
                placeholder="Иван Петров"
                autoComplete="name"
                value={guestName}
                onChange={(e) => {
                  setGuestName(e.target.value);
                  if (fieldErrors.clientName) {
                    setFieldErrors((prev) => ({ ...prev, clientName: '' }));
                  }
                }}
                error={fieldErrors.clientName}
              />

              <PhoneInput
                label="Номер телефона"
                value={guestPhone}
                onChange={(val) => {
                  setGuestPhone(val);
                  if (fieldErrors.clientPhone) {
                    setFieldErrors((prev) => ({ ...prev, clientPhone: '' }));
                  }
                }}
                error={fieldErrors.clientPhone}
              />
            </div>
          </div>
        )}

        <div className="space-y-1.5 pt-1">
          <div className="flex items-center justify-between">
            <label
              htmlFor="booking-notes"
              className="block text-xs font-medium text-secondary"
            >
              Пожелания для мастера (необязательно)
            </label>
            <span className="text-xs tabular-nums text-secondary">
              {notes.trim().length} / 500
            </span>
          </div>
          <textarea
            id="booking-notes"
            rows={3}
            maxLength={500}
            value={notes}
            onChange={(e) => onChangeNotes(e.target.value)}
            placeholder="Например, любимая укладка, длина висков или особенности стрижки..."
            className="w-full rounded-xl border border-subtle bg-surface px-4 py-3 text-sm text-primary placeholder:text-secondary/55 transition-all duration-200 focus:border-strong focus:outline-none focus:ring-2 focus:ring-primary/10"
          />
        </div>
      </Card>

      <div className="flex flex-col-reverse items-stretch justify-between gap-3 border-t border-subtle/80 pt-5 sm:flex-row sm:items-center">
        <Button
          variant="secondary"
          size="lg"
          disabled={submitting}
          onClick={() => onGoToStep(3)}
        >
          <span className="inline-flex items-center gap-2">
            <ArrowLeft className="h-4 w-4" />
            Назад
          </span>
        </Button>

        <Button type="submit" size="lg" isLoading={submitting}>
          <span className="inline-flex items-center gap-2">
            <Check className="h-4 w-4" />
            Подтвердить запись
          </span>
        </Button>
      </div>
    </form>
  );
}
