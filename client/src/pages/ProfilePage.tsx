import {
  ArrowUpRight,
  Calendar,
  CalendarPlus,
  Clock,
  LogOut,
  MapPin,
  RotateCcw,
  Star,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BarberProfileModal } from '../components/home/BarberProfileModal';
import { ClientLayout } from '../components/layout/ClientLayout';
import { CancelAppointmentModal } from '../components/profile/CancelAppointmentModal';
import { ReviewModal } from '../components/profile/ReviewModal';
import {
  Badge,
  Button,
  Card,
  SafeImage,
  SegmentedControl,
  type BadgeVariant,
} from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { apiFetch } from '../lib/api';
import { downloadAppointmentIcs } from '../lib/calendar';
import {
  formatCountRu,
  formatDurationMinutes,
  formatIsoDateDayMonth,
  formatIsoDateWeekdayRussian,
  formatPhoneDisplay,
  formatPrice,
  formatTimestampRussian,
  getRelativeVisitHeading,
  getTimeOfDayGreeting,
} from '../lib/format';
import type {
  Appointment,
  AppointmentStatus,
  MyAppointmentsResponse,
  Role,
} from '../types';

const ROLE_LABELS: Record<Role, string> = {
  CLIENT: 'Гость студии',
  BARBER: 'Барбер',
  ADMIN: 'Администратор',
};

const STATUS_META: Record<
  AppointmentStatus,
  { label: string; variant: BadgeVariant; dot?: boolean }
> = {
  CONFIRMED: { label: 'Запись подтверждена', variant: 'info', dot: true },
  COMPLETED: { label: 'Визит завершён', variant: 'success' },
  CANCELLED: { label: 'Отменена', variant: 'danger' },
  NO_SHOW: { label: 'Неявка', variant: 'danger' },
};

function buildRepeatBookingUrl(appointment: Appointment): string {
  const qs = new URLSearchParams();
  const ids = appointment.services.map((s) => s.serviceId).join(',');
  if (ids) {
    qs.set('serviceIds', ids);
  }
  if (appointment.barber.isActive !== false) {
    qs.set('barberId', String(appointment.barberId));
  }
  return `/booking?${qs.toString()}`;
}

export function ProfilePage() {
  const { user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<'upcoming' | 'past'>('upcoming');
  const [upcoming, setUpcoming] = useState<Appointment[]>([]);
  const [past, setPast] = useState<Appointment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [cancellingAppointment, setCancellingAppointment] =
    useState<Appointment | null>(null);
  const [reviewingAppointment, setReviewingAppointment] =
    useState<Appointment | null>(null);
  const [selectedBarberId, setSelectedBarberId] = useState<number | null>(null);

  const loadAppointments = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await apiFetch<MyAppointmentsResponse>('/api/appointments/my');
      setUpcoming(data.upcoming);
      setPast(data.past);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Не удалось загрузить ваши записи'
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user) {
      void loadAppointments();
    }
  }, [user, loadAppointments]);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const handleDownloadCalendar = (appointment: Appointment) => {
    downloadAppointmentIcs(appointment);
    toast.success('Событие сохранено в файл для календаря');
  };

  if (!user) return null;

  const rawFirstName = user.name.trim().split(/\s+/)[0] || user.name;
  const firstName = rawFirstName
    ? rawFirstName.charAt(0).toLocaleUpperCase('ru-RU') + rawFirstName.slice(1)
    : rawFirstName;
  const greeting = getTimeOfDayGreeting();
  const upcomingSummaryText =
    upcoming.length > 0
      ? `У вас ${formatCountRu(upcoming.length, 'предстоящий визит', 'предстоящих визита', 'предстоящих визитов')}`
      : 'Пока нет запланированных визитов';

  const visibleList = activeTab === 'upcoming' ? upcoming : past;
  const featuredAppointment =
    activeTab === 'upcoming' && upcoming.length > 0 ? upcoming[0] : null;
  const remainingList =
    featuredAppointment !== null ? upcoming.slice(1) : visibleList;

  return (
    <ClientLayout>
      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14 lg:px-10">
        <div className="border-b border-subtle/80 pb-8">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="text-xs font-medium text-brand-warm">
                  Личный кабинет
                </span>
                {user.role !== 'CLIENT' && (
                  <Badge variant="default">{ROLE_LABELS[user.role]}</Badge>
                )}
              </div>

              <h1 className="mt-2 text-3xl font-semibold tracking-[-0.03em] text-primary sm:text-4xl">
                {greeting}, {firstName}
              </h1>

              <div className="mt-2.5 flex flex-wrap items-center gap-3 text-sm text-secondary">
                <span className="font-medium tabular-nums text-primary">
                  {formatPhoneDisplay(user.phone)}
                </span>
                <span aria-hidden="true" className="text-subtle">
                  ·
                </span>
                <span>{isLoading ? 'Загружаем расписание...' : upcomingSummaryText}</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {user.role === 'ADMIN' && (
                <Link to="/admin">
                  <Button variant="secondary" size="sm">
                    Админ-панель
                  </Button>
                </Link>
              )}
              {user.role === 'BARBER' && (
                <Link to="/barber">
                  <Button variant="secondary" size="sm">
                    Кабинет мастера
                  </Button>
                </Link>
              )}
              <Link to="/booking">
                <Button size="sm">
                  <span className="inline-flex items-center gap-1.5">
                    Записаться
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </span>
                </Button>
              </Link>
              <Button variant="secondary" size="sm" onClick={handleLogout}>
                <span className="inline-flex items-center gap-1.5">
                  <LogOut className="h-3.5 w-3.5" />
                  Выйти
                </span>
              </Button>
            </div>
          </div>
        </div>

        <div className="mt-8">
          <SegmentedControl
            value={activeTab}
            onChange={setActiveTab}
            ariaLabel="Разделы записей"
            options={[
              { value: 'upcoming', label: 'Предстоящие', count: upcoming.length },
              { value: 'past', label: 'История', count: past.length },
            ]}
          />
        </div>

        <div key={activeTab} className="animate-fade-in mt-6 space-y-5">
          {isLoading ? (
            <div className="space-y-4">
              <div className="skeleton-shimmer h-56 rounded-2xl border border-subtle/80" />
              <div className="skeleton-shimmer h-40 rounded-2xl border border-subtle/80" />
            </div>
          ) : error ? (
            <Card padding="lg" className="text-center">
              <p className="text-sm text-status-danger-text">{error}</p>
              <div className="mt-4">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => void loadAppointments()}
                >
                  Повторить
                </Button>
              </div>
            </Card>
          ) : visibleList.length === 0 ? (
            <Card padding="lg" className="text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-muted text-secondary">
                <Calendar className="h-5 w-5" />
              </div>
              <h2 className="mt-4 text-lg font-semibold text-primary">
                {activeTab === 'upcoming'
                  ? 'Пока нет запланированных визитов'
                  : 'История визитов пока пуста'}
              </h2>
              <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-secondary">
                {activeTab === 'upcoming'
                  ? 'Выберите мастера, нужные услуги и удобное время — запись займёт меньше минуты.'
                  : 'После первого визита здесь сохранятся услуги, суммы и ваши впечатления.'}
              </p>
              <div className="mt-6">
                <Link to="/booking">
                  <Button size="sm">Записаться на стрижку</Button>
                </Link>
              </div>
            </Card>
          ) : (
            <>
              {featuredAppointment && (
                <Card
                  padding="lg"
                  className="relative overflow-hidden border-strong/50 bg-surface shadow-[0_8px_36px_rgba(29,29,31,0.06)]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <Badge variant="info" dot>
                      {STATUS_META[featuredAppointment.status].label}
                    </Badge>
                    <span className="text-xs font-medium tabular-nums text-secondary">
                      {formatIsoDateWeekdayRussian(featuredAppointment.date)} ·{' '}
                      {featuredAppointment.startTime} — {featuredAppointment.endTime}
                    </span>
                  </div>

                  <h2 className="mt-4 text-2xl font-semibold leading-snug tracking-[-0.025em] text-primary sm:text-[26px]">
                    {getRelativeVisitHeading(
                      featuredAppointment.date,
                      featuredAppointment.startTime,
                      featuredAppointment.barber.fullName
                    )}
                  </h2>

                  <div className="mt-6 flex flex-col justify-between gap-6 border-t border-subtle/70 pt-6 sm:flex-row sm:items-center">
                    <div className="flex items-start gap-4">
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedBarberId(featuredAppointment.barber.id)
                        }
                        className="group shrink-0 focus:outline-none"
                        title="Открыть профиль мастера"
                      >
                        <SafeImage
                          src={featuredAppointment.barber.photoUrl}
                          alt={featuredAppointment.barber.fullName}
                          fallbackSubLabel={featuredAppointment.barber.fullName}
                          portrait
                          wrapperClassName="h-20 w-16 overflow-hidden rounded-2xl border border-subtle/80 bg-muted"
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      </button>

                      <div className="min-w-0 space-y-1.5">
                        <p className="text-sm font-medium text-secondary">
                          {featuredAppointment.barber.position}
                        </p>
                        <p className="text-base font-semibold text-primary">
                          {featuredAppointment.services
                            .map((s) => s.name)
                            .join(', ')}
                        </p>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-secondary">
                          <span className="inline-flex items-center gap-1.5 tabular-nums">
                            <Clock className="h-3.5 w-3.5 text-brand-warm" />
                            {formatDurationMinutes(featuredAppointment.totalDuration)}
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <MapPin className="h-3.5 w-3.5 text-brand-warm" />
                            Москва, Малая Бронная, 18
                          </span>
                        </div>
                        {featuredAppointment.notes && (
                          <p className="pt-0.5 text-xs text-secondary">
                            Пожелания: {featuredAppointment.notes}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-row items-baseline justify-between gap-2 sm:flex-col sm:items-end">
                      <span className="text-xs text-secondary">К оплате в студии</span>
                      <span className="text-2xl font-semibold tabular-nums text-primary">
                        {formatPrice(featuredAppointment.totalPrice)}
                      </span>
                    </div>
                  </div>

                  <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-subtle/70 pt-5">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => handleDownloadCalendar(featuredAppointment)}
                    >
                      <span className="inline-flex items-center gap-2">
                        <CalendarPlus className="h-4 w-4 text-primary" />
                        Добавить в календарь (.ics)
                      </span>
                    </Button>

                    {featuredAppointment.canCancel && (
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() =>
                          setCancellingAppointment(featuredAppointment)
                        }
                      >
                        Отменить запись
                      </Button>
                    )}
                  </div>
                </Card>
              )}

              {remainingList.length > 0 && (
                <div className="space-y-4">
                  {featuredAppointment && (
                    <h3 className="pt-2 text-sm font-semibold text-secondary">
                      Другие запланированные визиты
                    </h3>
                  )}

                  {remainingList.map((appointment) => {
                    const statusMeta = STATUS_META[appointment.status];

                    return (
                      <Card key={appointment.id} padding="md">
                        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-subtle/70 pb-4">
                          <p className="text-sm font-semibold tabular-nums text-primary">
                            {formatIsoDateDayMonth(appointment.date)} ·{' '}
                            {appointment.startTime} — {appointment.endTime}
                          </p>
                          <Badge variant={statusMeta.variant} dot={statusMeta.dot}>
                            {statusMeta.label}
                          </Badge>
                        </div>

                        <div className="mt-4 flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
                          <div className="flex items-start gap-4">
                            <button
                              type="button"
                              onClick={() =>
                                setSelectedBarberId(appointment.barber.id)
                              }
                              className="group flex shrink-0 focus:outline-none"
                              title="Открыть профиль мастера"
                            >
                              <SafeImage
                                src={appointment.barber.photoUrl}
                                alt={appointment.barber.fullName}
                                fallbackSubLabel={appointment.barber.fullName}
                                portrait
                                wrapperClassName="h-16 w-12 overflow-hidden rounded-xl border border-subtle/80 bg-muted"
                                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                              />
                            </button>

                            <div className="min-w-0 space-y-1">
                              <button
                                type="button"
                                onClick={() =>
                                  setSelectedBarberId(appointment.barber.id)
                                }
                                className="text-left text-base font-semibold text-primary underline-offset-4 hover:underline"
                              >
                                {appointment.barber.fullName}
                              </button>
                              <p className="text-xs font-medium text-secondary">
                                {appointment.barber.position}
                              </p>
                              <p className="pt-1 text-sm text-primary">
                                {appointment.services.map((s) => s.name).join(', ')}
                              </p>
                              {appointment.notes && (
                                <p className="text-xs text-secondary">
                                  Пожелания: {appointment.notes}
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="flex shrink-0 items-baseline justify-between gap-4 border-t border-subtle/70 pt-3 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
                            <span className="text-xs tabular-nums text-secondary">
                              {formatDurationMinutes(appointment.totalDuration)}
                            </span>
                            <span className="text-lg font-semibold tabular-nums text-primary">
                              {formatPrice(appointment.totalPrice)}
                            </span>
                          </div>
                        </div>

                        {appointment.review && (
                          <div className="mt-5 rounded-2xl bg-main p-4">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-primary">
                                Ваш отзыв
                              </span>
                              <div className="flex items-center gap-2.5 text-xs tabular-nums text-secondary">
                                <span className="font-semibold text-primary">
                                  {appointment.review.rating} / 5
                                </span>
                                <span aria-hidden="true" className="text-subtle">
                                  ·
                                </span>
                                <span>
                                  {formatTimestampRussian(
                                    appointment.review.createdAt
                                  )}
                                </span>
                              </div>
                            </div>
                            <p className="mt-2 text-sm leading-relaxed text-secondary">
                              {appointment.review.comment}
                            </p>
                          </div>
                        )}

                        {(appointment.canCancel ||
                          appointment.canReview ||
                          appointment.status === 'COMPLETED') && (
                          <div className="mt-5 flex flex-wrap items-center justify-end gap-3 border-t border-subtle/70 pt-4">
                            {appointment.canCancel && (
                              <>
                                <Button
                                  variant="secondary"
                                  size="sm"
                                  onClick={() =>
                                    handleDownloadCalendar(appointment)
                                  }
                                >
                                  <span className="inline-flex items-center gap-1.5">
                                    <CalendarPlus className="h-3.5 w-3.5" />
                                    В календарь
                                  </span>
                                </Button>
                                <Button
                                  variant="danger"
                                  size="sm"
                                  onClick={() =>
                                    setCancellingAppointment(appointment)
                                  }
                                >
                                  Отменить запись
                                </Button>
                              </>
                            )}
                            {appointment.status === 'COMPLETED' && (
                              <Link to={buildRepeatBookingUrl(appointment)}>
                                <Button variant="secondary" size="sm">
                                  <span className="inline-flex items-center gap-1.5">
                                    <RotateCcw className="h-3.5 w-3.5" />
                                    Повторить визит
                                  </span>
                                </Button>
                              </Link>
                            )}
                            {appointment.canReview && (
                              <Button
                                size="sm"
                                onClick={() => setReviewingAppointment(appointment)}
                              >
                                <span className="inline-flex items-center gap-1.5">
                                  <Star className="h-3.5 w-3.5" />
                                  Оценить визит
                                </span>
                              </Button>
                            )}
                          </div>
                        )}
                      </Card>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      </section>

      <CancelAppointmentModal
        appointment={cancellingAppointment}
        onClose={() => setCancellingAppointment(null)}
        onCancelled={() => void loadAppointments()}
      />

      <ReviewModal
        appointment={reviewingAppointment}
        onClose={() => setReviewingAppointment(null)}
        onSubmitted={() => void loadAppointments()}
      />

      <BarberProfileModal
        barberId={selectedBarberId}
        allowInactive
        onClose={() => setSelectedBarberId(null)}
      />
    </ClientLayout>
  );
}
