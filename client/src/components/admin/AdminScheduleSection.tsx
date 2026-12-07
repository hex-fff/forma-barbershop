import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useToast } from '../../context/ToastContext';
import { ApiError, apiFetch } from '../../lib/api';
import {
  addDaysIso,
  formatIsoDateWeekdayRussian,
  getTodayIsoDateMoscow,
  getWeekRangeLabel,
} from '../../lib/format';
import type {
  AdminAppointmentsResponse,
  AdminBarber,
  AdminBarbersResponse,
  AdminOverviewStats,
  AdminService,
  AdminServicesResponse,
  Appointment,
} from '../../types';
import { Button, Card, SegmentedControl, Spinner } from '../ui';
import { AppointmentDetailModal } from './AppointmentDetailModal';
import {
  ManualAppointmentModal,
  type ManualAppointmentPrefill,
} from './ManualAppointmentModal';
import { ScheduleDayGrid } from './ScheduleDayGrid';
import { ScheduleWeekGrid } from './ScheduleWeekGrid';

export function AdminScheduleSection() {
  const toast = useToast();
  const initialToday = getTodayIsoDateMoscow();

  const [view, setView] = useState<'day' | 'week'>('day');
  const [date, setDate] = useState<string>(initialToday);
  const [includeCancelled, setIncludeCancelled] = useState(false);
  const [weekBarberFilter, setWeekBarberFilter] = useState<number | null>(null);

  const [scheduleData, setScheduleData] =
    useState<AdminAppointmentsResponse | null>(null);
  const [overview, setOverview] = useState<AdminOverviewStats | null>(null);
  const [allBarbers, setAllBarbers] = useState<AdminBarber[]>([]);
  const [allServices, setAllServices] = useState<AdminService[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [detailAppointment, setDetailAppointment] =
    useState<Appointment | null>(null);
  const [manualModalOpen, setManualModalOpen] = useState(false);
  const [editingAppointment, setEditingAppointment] =
    useState<Appointment | null>(null);
  const [manualPrefill, setManualPrefill] =
    useState<ManualAppointmentPrefill | null>(null);

  const loadReferenceData = useCallback(async () => {
    try {
      const [overviewRes, barbersRes, servicesRes] = await Promise.all([
        apiFetch<{ stats: AdminOverviewStats }>('/api/admin/overview'),
        apiFetch<AdminBarbersResponse>('/api/admin/barbers'),
        apiFetch<AdminServicesResponse>('/api/admin/services'),
      ]);
      setOverview(overviewRes.stats);
      setAllBarbers(barbersRes.barbers);
      setAllServices(servicesRes.services);
    } catch {
      // Обрабатывается основным загрузчиком расписания
    }
  }, []);

  const loadAppointments = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({
        date,
        view,
        includeCancelled: includeCancelled ? 'true' : 'false',
      });
      const res = await apiFetch<AdminAppointmentsResponse>(
        `/api/admin/appointments?${qs.toString()}`
      );
      setScheduleData(res);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) return;
      const msg =
        err instanceof Error ? err.message : 'Не удалось загрузить расписание';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [date, view, includeCancelled, toast]);

  useEffect(() => {
    void loadReferenceData();
  }, [loadReferenceData]);

  useEffect(() => {
    void loadAppointments();
  }, [loadAppointments]);

  const refreshAll = () => {
    void Promise.all([loadAppointments(), loadReferenceData()]);
  };

  const handleAppointmentUpdated = (updatedAppointment?: Appointment) => {
    if (updatedAppointment) {
      setDetailAppointment(updatedAppointment);
    }
    refreshAll();
  };

  const todayDate = scheduleData?.todayDate ?? initialToday;

  const handleShiftDate = (delta: number) => {
    const step = view === 'week' ? delta * 7 : delta;
    setDate((prev) => addDaysIso(prev, step));
  };

  const handleOpenCreateModal = (prefill?: ManualAppointmentPrefill) => {
    if (date < todayDate && !prefill?.date) {
      setManualPrefill({ ...prefill, date: todayDate });
    } else {
      setManualPrefill(prefill ?? { date });
    }
    setEditingAppointment(null);
    setManualModalOpen(true);
  };

  const handleSelectEmptySlot = (barberId: number, startTime: string) => {
    if (date < todayDate) {
      toast.info('Для создания записи выберите сегодняшний или будущий день');
      return;
    }
    handleOpenCreateModal({ barberId, date, startTime });
  };

  const dateTitle = scheduleData
    ? view === 'week'
      ? getWeekRangeLabel(scheduleData.rangeStart, scheduleData.rangeEnd)
      : formatIsoDateWeekdayRussian(scheduleData.date)
    : formatIsoDateWeekdayRussian(date);

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-medium text-brand-warm">Расписание студии</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-[-0.025em] text-primary sm:text-3xl">
            Сетка записей
          </h1>
        </div>

        <Button onClick={() => handleOpenCreateModal()}>
          <span className="inline-flex items-center gap-1.5">
            <Plus className="h-4 w-4" />
            Новая запись
          </span>
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Card padding="sm">
          <p className="text-xs font-medium text-secondary">Записей сегодня</p>
          <p className="mt-1.5 text-2xl font-semibold tabular-nums text-primary">
            {overview?.todayAppointments ?? '—'}
          </p>
        </Card>
        <Card padding="sm">
          <p className="text-xs font-medium text-secondary">Завершено сегодня</p>
          <p className="mt-1.5 text-2xl font-semibold tabular-nums text-primary">
            {overview?.todayCompleted ?? '—'}
          </p>
        </Card>
        <Card padding="sm">
          <p className="text-xs font-medium text-secondary">Активных мастеров</p>
          <p className="mt-1.5 text-2xl font-semibold tabular-nums text-primary">
            {overview?.activeBarbers ?? '—'}
          </p>
        </Card>
        <Card padding="sm">
          <p className="text-xs font-medium text-secondary">Услуг в прайсе</p>
          <p className="mt-1.5 text-2xl font-semibold tabular-nums text-primary">
            {overview?.activeServices ?? '—'}
          </p>
        </Card>
      </div>

      <Card padding="sm" className="space-y-4">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="flex flex-wrap items-center gap-3">
            <SegmentedControl
              value={view}
              onChange={setView}
              ariaLabel="Режим отображения расписания"
              options={[
                { value: 'day', label: 'День' },
                { value: 'week', label: 'Неделя' },
              ]}
            />

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleShiftDate(-1)}
                aria-label="Предыдущий период"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-subtle bg-surface text-primary transition-colors hover:border-strong hover:bg-muted/60"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>

              <Button
                variant={date === todayDate ? 'primary' : 'secondary'}
                size="sm"
                onClick={() => setDate(todayDate)}
              >
                Сегодня
              </Button>

              <button
                type="button"
                onClick={() => handleShiftDate(1)}
                aria-label="Следующий период"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-subtle bg-surface text-primary transition-colors hover:border-strong hover:bg-muted/60"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <p className="text-sm font-semibold text-primary sm:text-base">
              {dateTitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <input
              type="date"
              aria-label="Выбрать дату"
              value={date}
              onChange={(e) => {
                if (e.target.value) setDate(e.target.value);
              }}
              className="h-9 rounded-full border border-subtle bg-surface px-3.5 text-xs font-medium tabular-nums text-primary focus:border-strong focus:outline-none"
            />

            <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-subtle bg-main/60 px-3.5 py-2 text-xs font-medium text-secondary transition-colors hover:text-primary">
              <input
                type="checkbox"
                checked={includeCancelled}
                onChange={(e) => setIncludeCancelled(e.target.checked)}
                className="h-3.5 w-3.5 rounded accent-accent"
              />
              <span>Показывать отменённые</span>
            </label>
          </div>
        </div>
      </Card>

      {loading && !scheduleData ? (
        <div className="space-y-4">
          <div className="skeleton-shimmer h-[460px] rounded-2xl border border-subtle/80" />
        </div>
      ) : error && !scheduleData ? (
        <Card padding="lg" className="text-center">
          <p className="text-sm text-status-danger-text">{error}</p>
          <div className="mt-4">
            <Button variant="secondary" size="sm" onClick={refreshAll}>
              Повторить
            </Button>
          </div>
        </Card>
      ) : scheduleData ? (
        <div className="relative">
          {loading && (
            <div className="pointer-events-none absolute right-3 top-3 z-[25] inline-flex items-center gap-2 rounded-full border border-subtle/80 bg-surface/95 px-3 py-1.5 text-xs font-medium text-secondary shadow-sm backdrop-blur-md">
              <Spinner size="sm" className="text-primary" />
              <span>Обновляем...</span>
            </div>
          )}

          {view === 'day' ? (
            <ScheduleDayGrid
              date={scheduleData.date}
              todayDate={todayDate}
              barbers={scheduleData.barbers}
              appointments={scheduleData.appointments}
              onSelectAppointment={(appt) => setDetailAppointment(appt)}
              onSelectEmptySlot={handleSelectEmptySlot}
            />
          ) : (
            <ScheduleWeekGrid
              rangeStart={scheduleData.rangeStart}
              todayDate={todayDate}
              barbers={scheduleData.barbers}
              selectedBarberId={weekBarberFilter}
              onChangeBarberFilter={setWeekBarberFilter}
              appointments={scheduleData.appointments}
              onSwitchToDay={(targetIso) => {
                setDate(targetIso);
                setView('day');
              }}
              onSelectAppointment={(appt) => setDetailAppointment(appt)}
            />
          )}
        </div>
      ) : null}

      <AppointmentDetailModal
        appointment={detailAppointment}
        onClose={() => setDetailAppointment(null)}
        onEdit={(appt) => {
          setEditingAppointment(appt);
          setManualPrefill(null);
          setManualModalOpen(true);
        }}
        onUpdated={handleAppointmentUpdated}
      />

      <ManualAppointmentModal
        isOpen={manualModalOpen}
        editingAppointment={editingAppointment}
        prefill={manualPrefill}
        barbers={allBarbers}
        services={allServices}
        onClose={() => {
          setManualModalOpen(false);
          setEditingAppointment(null);
          setManualPrefill(null);
        }}
        onSaved={refreshAll}
      />
    </div>
  );
}
