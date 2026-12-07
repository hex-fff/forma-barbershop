import { CalendarClock, Edit3, Eye, EyeOff, Plus } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useToast } from '../../context/ToastContext';
import { apiFetch, ApiError } from '../../lib/api';
import {
  DAY_NAMES_SHORT,
  formatCountRu,
  formatPhoneDisplay,
} from '../../lib/format';
import type {
  AdminBarber,
  AdminBarbersResponse,
  AdminService,
  AdminServicesResponse,
} from '../../types';
import {
  Badge,
  Button,
  Card,
  Modal,
  SafeImage,
  SegmentedControl,
  Spinner,
} from '../ui';
import { BarberFormModal } from './BarberFormModal';
import { BarberScheduleModal } from './BarberScheduleModal';

export function AdminTeamSection() {
  const toast = useToast();

  const [barbers, setBarbers] = useState<AdminBarber[]>([]);
  const [services, setServices] = useState<AdminService[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [tab, setTab] = useState<'active' | 'hidden'>('active');
  const [formOpen, setFormOpen] = useState(false);
  const [editingBarber, setEditingBarber] = useState<AdminBarber | null>(null);
  const [scheduleBarber, setScheduleBarber] = useState<AdminBarber | null>(null);
  const [togglingBarber, setTogglingBarber] = useState<AdminBarber | null>(null);
  const [toggleSubmitting, setToggleSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [barbersRes, servicesRes] = await Promise.all([
        apiFetch<AdminBarbersResponse>('/api/admin/barbers'),
        apiFetch<AdminServicesResponse>('/api/admin/services'),
      ]);
      setBarbers(barbersRes.barbers);
      setServices(servicesRes.services);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Не удалось загрузить команду'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const activeBarbers = useMemo(
    () => barbers.filter((b) => b.isActive),
    [barbers]
  );
  const hiddenBarbers = useMemo(
    () => barbers.filter((b) => !b.isActive),
    [barbers]
  );

  const visibleBarbers = tab === 'active' ? activeBarbers : hiddenBarbers;

  const handleConfirmToggleActive = async () => {
    if (!togglingBarber) return;
    setToggleSubmitting(true);
    try {
      const nextActive = !togglingBarber.isActive;
      await apiFetch(`/api/admin/barbers/${togglingBarber.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: nextActive }),
      });
      toast.success(
        nextActive
          ? 'Мастер возвращён в активную команду'
          : 'Мастер скрыт с витрины и из онлайн-записи'
      );
      setTogglingBarber(null);
      void loadData();
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) return;
      toast.error(
        err instanceof ApiError ? err.message : 'Не удалось обновить статус'
      );
    } finally {
      setToggleSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-medium text-brand-warm">Команда студии</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-[-0.025em] text-primary sm:text-3xl">
            Мастера и графики смен
          </h1>
          <p className="mt-1 text-sm text-secondary">
            Настройка рабочих дней, профилей и списка выполняемых услуг.
          </p>
        </div>

        <Button
          onClick={() => {
            setEditingBarber(null);
            setFormOpen(true);
          }}
        >
          <span className="inline-flex items-center gap-1.5">
            <Plus className="h-4 w-4" />
            Добавить мастера
          </span>
        </Button>
      </div>

      <SegmentedControl
        value={tab}
        onChange={setTab}
        ariaLabel="Статус мастеров"
        options={[
          { value: 'active', label: 'Активные', count: activeBarbers.length },
          { value: 'hidden', label: 'Скрытые', count: hiddenBarbers.length },
        ]}
      />

      {loading ? (
        <div className="flex items-center justify-center gap-3 rounded-2xl border border-subtle/80 bg-surface py-16 text-sm text-secondary">
          <Spinner size="md" className="text-primary" />
          <span>Загружаем команду...</span>
        </div>
      ) : error ? (
        <Card padding="lg" className="text-center">
          <p className="text-sm text-status-danger-text">{error}</p>
          <div className="mt-4">
            <Button variant="secondary" size="sm" onClick={() => void loadData()}>
              Повторить
            </Button>
          </div>
        </Card>
      ) : visibleBarbers.length === 0 ? (
        <Card padding="lg" className="text-center text-sm text-secondary">
          {tab === 'active'
            ? 'Активных мастеров пока нет.'
            : 'Скрытых мастеров нет.'}
        </Card>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {visibleBarbers.map((barber) => {
            const workingSchedules = barber.schedules.filter((s) => s.isWorking);
            const daysText = workingSchedules
              .map((s) => DAY_NAMES_SHORT[s.dayOfWeek])
              .filter(Boolean)
              .join(', ');
            const sampleHours = workingSchedules[0]
              ? `${workingSchedules[0].startTime}–${workingSchedules[0].endTime}`
              : null;

            return (
              <Card key={barber.id} padding="md" className="flex flex-col justify-between gap-5">
                <div className="flex flex-col gap-4 sm:flex-row">
                  <SafeImage
                    src={barber.photoUrl}
                    alt={barber.fullName}
                    fallbackSubLabel={barber.fullName}
                    portrait
                    wrapperClassName="aspect-[3/4] w-24 shrink-0 overflow-hidden rounded-2xl border border-subtle/80 bg-muted"
                    className="h-full w-full object-cover"
                  />

                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <h2 className="text-lg font-semibold text-primary">
                          {barber.fullName}
                        </h2>
                        <p className="text-xs font-medium text-secondary">
                          {barber.position}
                        </p>
                      </div>
                      <Badge
                        variant={barber.isActive ? 'success' : 'default'}
                        dot={barber.isActive}
                      >
                        {barber.isActive ? 'Активен' : 'Скрыт'}
                      </Badge>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-xs text-secondary tabular-nums">
                      {barber.rating !== null ? (
                        <span className="inline-flex items-center gap-1.5 font-semibold text-primary">
                          <span
                            aria-hidden="true"
                            className="h-1.5 w-1.5 rounded-full bg-brand-warm"
                          />
                          {barber.rating.toFixed(1)}
                          <span className="font-normal text-secondary">
                            ({formatCountRu(barber.reviewCount, 'отзыв', 'отзыва', 'отзывов')})
                          </span>
                        </span>
                      ) : (
                        <span>Пока без отзывов</span>
                      )}
                      <span>·</span>
                      <span>
                        {formatCountRu(
                          barber.serviceIds.length,
                          'услуга',
                          'услуги',
                          'услуг'
                        )}
                      </span>
                    </div>

                    {barber.bio && (
                      <p className="line-clamp-2 text-xs leading-relaxed text-secondary">
                        {barber.bio}
                      </p>
                    )}

                    <div className="space-y-0.5 pt-1 text-xs text-secondary tabular-nums">
                      <p>
                        <strong className="font-medium text-primary">График: </strong>
                        {daysText
                          ? `${daysText}${sampleHours ? ` · ${sampleHours}` : ''}`
                          : 'Все дни выходные'}
                      </p>
                      {barber.userPhone && (
                        <p>
                          <strong className="font-medium text-primary">
                            Телефон входа:{' '}
                          </strong>
                          {formatPhoneDisplay(barber.userPhone)}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 border-t border-subtle/70 pt-4">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => setScheduleBarber(barber)}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <CalendarClock className="h-3.5 w-3.5" />
                      График работы
                    </span>
                  </Button>

                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      setEditingBarber(barber);
                      setFormOpen(true);
                    }}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <Edit3 className="h-3.5 w-3.5" />
                      Редактировать
                    </span>
                  </Button>

                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setTogglingBarber(barber)}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      {barber.isActive ? (
                        <>
                          <EyeOff className="h-3.5 w-3.5" />
                          Скрыть
                        </>
                      ) : (
                        <>
                          <Eye className="h-3.5 w-3.5" />
                          Вернуть в команду
                        </>
                      )}
                    </span>
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <BarberFormModal
        isOpen={formOpen}
        editingBarber={editingBarber}
        services={services}
        onClose={() => {
          setFormOpen(false);
          setEditingBarber(null);
        }}
        onSaved={() => void loadData()}
      />

      <BarberScheduleModal
        barber={scheduleBarber}
        onClose={() => setScheduleBarber(null)}
        onSaved={() => void loadData()}
      />

      <Modal
        isOpen={togglingBarber !== null}
        onClose={() => setTogglingBarber(null)}
        disableClose={toggleSubmitting}
        title={
          togglingBarber?.isActive
            ? 'Скрыть мастера?'
            : 'Вернуть мастера в команду?'
        }
        subtitle="Доступность для онлайн-записи"
        maxWidthClass="max-w-md"
      >
        {togglingBarber && (
          <div className="space-y-4">
            <p className="text-sm leading-relaxed text-secondary">
              {togglingBarber.isActive ? (
                <>
                  Мастер{' '}
                  <strong className="text-primary">
                    {togglingBarber.fullName}
                  </strong>{' '}
                  пропадёт с витрины сайта и из онлайн-записи, но все его прошлые
                  визиты сохранятся в истории.
                </>
              ) : (
                <>
                  Мастер{' '}
                  <strong className="text-primary">
                    {togglingBarber.fullName}
                  </strong>{' '}
                  снова появится на витрине и станет доступен для онлайн-записи.
                </>
              )}
            </p>
            <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
              <Button
                variant="secondary"
                disabled={toggleSubmitting}
                onClick={() => setTogglingBarber(null)}
              >
                Отмена
              </Button>
              <Button
                variant={togglingBarber.isActive ? 'danger' : 'primary'}
                isLoading={toggleSubmitting}
                onClick={() => void handleConfirmToggleActive()}
              >
                {togglingBarber.isActive ? 'Скрыть мастера' : 'Вернуть в команду'}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
