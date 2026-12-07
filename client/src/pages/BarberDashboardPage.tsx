import {
  Calendar,
  Check,
  Clock,
  MessageSquare,
  Phone,
  RefreshCw,
  ShieldAlert,
  UserX,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BarberLayout } from '../components/layout/BarberLayout';
import {
  Badge,
  Button,
  Card,
  SegmentedControl,
} from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { apiFetch, ApiError } from '../lib/api';
import { APPOINTMENT_STATUS_DISPLAY } from '../lib/appointmentStatus';
import {
  addDaysIso,
  formatDurationMinutes,
  formatIsoDateWeekdayRussian,
  formatPhoneDisplay,
  formatPrice,
  getTimeOfDayGreeting,
  getTodayIsoDateMoscow,
} from '../lib/format';
import type { Appointment, BarberTodayResponse } from '../types';

export function BarberDashboardPage() {
  const { user } = useAuth();
  const toast = useToast();

  const [dayMode, setDayMode] = useState<'today' | 'tomorrow'>('today');
  const [todayDate, setTodayDate] = useState<string>(() =>
    getTodayIsoDateMoscow()
  );
  const [data, setData] = useState<BarberTodayResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [forbiddenMessage, setForbiddenMessage] = useState<string | null>(null);
  const [updatingAction, setUpdatingAction] = useState<{
    id: number;
    status: 'COMPLETED' | 'NO_SHOW' | 'CONFIRMED';
  } | null>(null);

  const selectedDate =
    dayMode === 'today' ? todayDate : addDaysIso(todayDate, 1);

  const loadShift = useCallback(
    async (silent = false) => {
      if (silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);
      setForbiddenMessage(null);
      try {
        const qs = new URLSearchParams({ date: selectedDate });
        const res = await apiFetch<BarberTodayResponse>(
          `/api/barber/appointments/today?${qs.toString()}`
        );
        setTodayDate(res.todayDate);
        setData(res);
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) {
          return;
        }
        if (err instanceof ApiError && err.status === 403) {
          setData(null);
          setForbiddenMessage(err.message);
          return;
        }
        const msg =
          err instanceof Error
            ? err.message
            : 'Не удалось загрузить расписание смены';
        setError(msg);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [selectedDate]
  );

  useEffect(() => {
    void loadShift();
  }, [loadShift]);

  const handleStatusChange = async (
    appointment: Appointment,
    status: 'COMPLETED' | 'NO_SHOW' | 'CONFIRMED'
  ) => {
    setUpdatingAction({ id: appointment.id, status });
    try {
      await apiFetch(`/api/barber/appointments/${appointment.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });

      const feedback =
        status === 'COMPLETED'
          ? 'Визит отмечен завершённым'
          : status === 'NO_SHOW'
            ? 'Отмечена неявка клиента'
            : 'Статус возвращён в «Ожидается»';
      toast.success(feedback);
      await loadShift(true);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        return;
      }
      if (err instanceof ApiError && err.status === 403) {
        setForbiddenMessage(err.message);
        setData(null);
        return;
      }
      toast.error(
        err instanceof ApiError
          ? err.message
          : 'Не удалось обновить статус визита'
      );
    } finally {
      setUpdatingAction(null);
    }
  };

  if (forbiddenMessage) {
    return (
      <BarberLayout>
        <div className="mx-auto max-w-lg py-10">
          <Card padding="lg" className="text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-muted text-secondary">
              <ShieldAlert className="h-5 w-5" />
            </div>
            <h1 className="mt-4 text-xl font-semibold tracking-[-0.02em] text-primary">
              {forbiddenMessage}
            </h1>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-secondary">
              Ваш профиль сейчас скрыт в настройках студии. Для восстановления
              доступа обратитесь к администратору FORMA.
            </p>
            <div className="mt-6">
              <Link to="/">
                <Button variant="secondary">Вернуться на главную</Button>
              </Link>
            </div>
          </Card>
        </div>
      </BarberLayout>
    );
  }

  const firstName =
    (data?.barber.fullName ?? user?.name ?? '').trim().split(/\s+/)[0] ||
    'мастер';
  const greeting = getTimeOfDayGreeting();
  const displayDate = data?.date ?? selectedDate;

  const activeVisitsCount = data
    ? data.summary.confirmed + data.summary.completed + data.summary.noShow
    : 0;

  const extraNoteParts: string[] = [];
  if (data && data.summary.noShow > 0) {
    extraNoteParts.push(`неявок: ${data.summary.noShow}`);
  }
  if (data && data.summary.cancelled > 0) {
    extraNoteParts.push(`отменено: ${data.summary.cancelled}`);
  }

  return (
    <BarberLayout>
      <div className="space-y-6">
        <div className="flex flex-col justify-between gap-5 border-b border-subtle/80 pb-6 sm:flex-row sm:items-end">
          <div>
            <p className="text-sm font-medium text-brand-warm">
              {formatIsoDateWeekdayRussian(displayDate)}
            </p>
            <h1 className="mt-1.5 text-2xl font-semibold tracking-[-0.025em] text-primary sm:text-3xl">
              {greeting}, {firstName}
            </h1>
            <div className="mt-2.5 flex flex-wrap items-center gap-2.5">
              {data && (
                <Badge
                  variant={data.shift.isWorking ? 'success' : 'default'}
                  dot={data.shift.isWorking}
                >
                  {data.shift.isWorking
                    ? `Смена ${data.shift.startTime} — ${data.shift.endTime}`
                    : dayMode === 'today'
                      ? 'Сегодня выходной'
                      : 'Завтра выходной'}
                </Badge>
              )}
              {data?.barber.position && (
                <span className="text-xs font-medium text-secondary">
                  {data.barber.position}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <SegmentedControl
              value={dayMode}
              onChange={setDayMode}
              ariaLabel="Выбор дня смены"
              options={[
                { value: 'today', label: 'Сегодня' },
                { value: 'tomorrow', label: 'Завтра' },
              ]}
            />

            <Button
              variant="secondary"
              size="sm"
              disabled={refreshing}
              onClick={() => void loadShift(true)}
            >
              <span className="inline-flex items-center gap-1.5">
                <RefreshCw
                  className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`}
                />
                Обновить
              </span>
            </Button>
          </div>
        </div>

        <div className="space-y-2">
          <div className="grid grid-cols-3 gap-3 sm:gap-4">
            <Card padding="sm">
              <p className="text-xs font-medium text-secondary">
                Активных записей
              </p>
              <p className="mt-1.5 text-2xl font-semibold tabular-nums text-primary">
                {loading && !data ? '—' : activeVisitsCount}
              </p>
            </Card>

            <Card padding="sm">
              <p className="text-xs font-medium text-secondary">Ожидают</p>
              <p className="mt-1.5 text-2xl font-semibold tabular-nums text-status-info-text">
                {loading && !data ? '—' : (data?.summary.confirmed ?? 0)}
              </p>
            </Card>

            <Card padding="sm">
              <p className="text-xs font-medium text-secondary">Завершено</p>
              <p className="mt-1.5 text-2xl font-semibold tabular-nums text-status-success-text">
                {loading && !data ? '—' : (data?.summary.completed ?? 0)}
              </p>
            </Card>
          </div>

          {extraNoteParts.length > 0 && (
            <p className="px-1 text-xs tabular-nums text-secondary">
              Помимо этого за день: {extraNoteParts.join(' · ')}
            </p>
          )}
        </div>

        {loading && !data ? (
          <div className="space-y-4">
            {Array.from({ length: 2 }).map((_, idx) => (
              <div
                key={idx}
                className="skeleton-shimmer h-44 rounded-2xl border border-subtle/80"
              />
            ))}
          </div>
        ) : error && !data ? (
          <Card padding="lg" className="text-center">
            <p className="text-sm text-status-danger-text">{error}</p>
            <div className="mt-4">
              <Button variant="secondary" size="sm" onClick={() => void loadShift()}>
                Повторить
              </Button>
            </div>
          </Card>
        ) : data && data.appointments.length === 0 ? (
          <Card padding="lg" className="text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-muted text-secondary">
              <Calendar className="h-5 w-5" />
            </div>
            <h2 className="mt-4 text-lg font-semibold text-primary">
              {!data.shift.isWorking
                ? dayMode === 'today'
                  ? 'Сегодня у вас выходной'
                  : 'Завтра у вас выходной'
                : dayMode === 'today'
                  ? 'На сегодня записей пока нет'
                  : 'На завтра записей пока нет'}
            </h2>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-secondary">
              Новые записи гостей и администратора появятся в этой ленте сразу
              после оформления.
            </p>
          </Card>
        ) : data ? (
          <div className="space-y-4">
            {data.appointments.map((appointment) => {
              const statusMeta = APPOINTMENT_STATUS_DISPLAY[appointment.status];
              const isRowBusy = updatingAction?.id === appointment.id;
              const isCancelled = appointment.status === 'CANCELLED';

              return (
                <Card
                  key={appointment.id}
                  padding="md"
                  className={`space-y-4 transition-opacity ${
                    isCancelled ? 'bg-main/70 opacity-65' : ''
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-subtle/70 pb-4">
                    <div className="flex items-baseline gap-3">
                      <span
                        className={`text-xl font-semibold tabular-nums sm:text-2xl ${
                          isCancelled
                            ? 'text-secondary line-through'
                            : 'text-primary'
                        }`}
                      >
                        {appointment.startTime} — {appointment.endTime}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-medium tabular-nums text-secondary">
                        <Clock className="h-3.5 w-3.5" />
                        {formatDurationMinutes(appointment.totalDuration)}
                      </span>
                    </div>

                    <Badge variant={statusMeta.variant} dot={statusMeta.dot}>
                      {statusMeta.barberLabel}
                    </Badge>
                  </div>

                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-3">
                        <h2 className="text-lg font-semibold text-primary">
                          {appointment.clientName}
                        </h2>
                        <a
                          href={`tel:${appointment.clientPhone}`}
                          className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1 text-xs font-medium tabular-nums text-primary transition-colors hover:bg-strong/40"
                        >
                          <Phone className="h-3 w-3 text-brand-warm" />
                          {formatPhoneDisplay(appointment.clientPhone)}
                        </a>
                      </div>

                      <p className="text-sm font-medium text-primary">
                        {appointment.services.map((s) => s.name).join(', ')}
                      </p>
                    </div>

                    <div className="shrink-0 text-left sm:text-right">
                      <span className="text-xl font-semibold tabular-nums text-primary">
                        {formatPrice(appointment.totalPrice)}
                      </span>
                    </div>
                  </div>

                  {appointment.notes && (
                    <div className="flex items-start gap-2.5 rounded-2xl bg-main px-4 py-3 text-sm">
                      <MessageSquare className="mt-0.5 h-4 w-4 shrink-0 text-brand-warm" />
                      <div className="min-w-0">
                        <span className="text-xs font-semibold text-secondary">
                          Пожелания гостя:
                        </span>
                        <p className="mt-0.5 leading-relaxed text-primary">
                          {appointment.notes}
                        </p>
                      </div>
                    </div>
                  )}

                  {appointment.status === 'CONFIRMED' && (
                    <div className="flex flex-col gap-2.5 border-t border-subtle/70 pt-4 sm:flex-row sm:items-center sm:justify-end">
                      <Button
                        variant="danger"
                        size="md"
                        isLoading={
                          isRowBusy && updatingAction?.status === 'NO_SHOW'
                        }
                        disabled={
                          isRowBusy && updatingAction?.status !== 'NO_SHOW'
                        }
                        onClick={() =>
                          void handleStatusChange(appointment, 'NO_SHOW')
                        }
                      >
                        <span className="inline-flex items-center gap-2">
                          <UserX className="h-4 w-4" />
                          Клиент не пришёл
                        </span>
                      </Button>

                      <Button
                        variant="primary"
                        size="md"
                        isLoading={
                          isRowBusy && updatingAction?.status === 'COMPLETED'
                        }
                        disabled={
                          isRowBusy && updatingAction?.status !== 'COMPLETED'
                        }
                        onClick={() =>
                          void handleStatusChange(appointment, 'COMPLETED')
                        }
                      >
                        <span className="inline-flex items-center gap-2">
                          <Check className="h-4 w-4" />
                          Завершить визит
                        </span>
                      </Button>
                    </div>
                  )}

                  {(appointment.status === 'COMPLETED' ||
                    appointment.status === 'NO_SHOW') &&
                    appointment.review === null && (
                      <div className="flex justify-end border-t border-subtle/70 pt-3">
                        <button
                          type="button"
                          disabled={isRowBusy}
                          onClick={() =>
                            void handleStatusChange(appointment, 'CONFIRMED')
                          }
                          className="text-xs font-medium text-secondary underline-offset-4 transition-colors hover:text-primary hover:underline disabled:opacity-50"
                        >
                          {isRowBusy && updatingAction?.status === 'CONFIRMED'
                            ? 'Возвращаем...'
                            : 'Вернуть в «Ожидается»'}
                        </button>
                      </div>
                    )}
                </Card>
              );
            })}
          </div>
        ) : null}
      </div>
    </BarberLayout>
  );
}