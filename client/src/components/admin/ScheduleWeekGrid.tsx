import { useEffect, useMemo } from 'react';
import { APPOINTMENT_STATUS_DISPLAY } from '../../lib/appointmentStatus';
import {
  addDaysIso,
  formatPrice,
  getDayRibbonParts,
} from '../../lib/format';
import type { AdminScheduleBarber, Appointment } from '../../types';
import { SafeImage, SegmentedControl } from '../ui';

interface ScheduleWeekGridProps {
  rangeStart: string;
  todayDate: string;
  barbers: AdminScheduleBarber[];
  selectedBarberId: number | null;
  onChangeBarberFilter: (barberId: number | null) => void;
  appointments: Appointment[];
  onSwitchToDay: (date: string) => void;
  onSelectAppointment: (appointment: Appointment) => void;
}

const DOT_COLOR: Record<Appointment['status'], string> = {
  CONFIRMED: 'bg-status-info-text',
  COMPLETED: 'bg-status-success-text',
  CANCELLED: 'bg-status-danger-text',
  NO_SHOW: 'bg-status-danger-text',
};

export function ScheduleWeekGrid({
  rangeStart,
  todayDate,
  barbers,
  selectedBarberId,
  onChangeBarberFilter,
  appointments,
  onSwitchToDay,
  onSelectAppointment,
}: ScheduleWeekGridProps) {
  const weekDates = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDaysIso(rangeStart, i)),
    [rangeStart]
  );

  const filterOptions = useMemo(
    () => [
      { value: 'all', label: 'Все мастера' },
      ...barbers.map((b) => ({
        value: String(b.id),
        label: b.fullName,
      })),
    ],
    [barbers]
  );

  const hasSelectedBarberInWeek =
    selectedBarberId !== null && barbers.some((b) => b.id === selectedBarberId);
  const effectiveBarberId = hasSelectedBarberInWeek ? selectedBarberId : null;

  useEffect(() => {
    if (selectedBarberId !== null && !hasSelectedBarberInWeek) {
      onChangeBarberFilter(null);
    }
  }, [selectedBarberId, hasSelectedBarberInWeek, onChangeBarberFilter]);

  const filteredAppointments = useMemo(() => {
    if (effectiveBarberId === null) return appointments;
    return appointments.filter((a) => a.barberId === effectiveBarberId);
  }, [appointments, effectiveBarberId]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SegmentedControl
          value={effectiveBarberId === null ? 'all' : String(effectiveBarberId)}
          onChange={(val) =>
            onChangeBarberFilter(val === 'all' ? null : Number(val))
          }
          options={filterOptions}
          ariaLabel="Фильтр по мастеру"
        />

        <span className="text-xs tabular-nums text-secondary">
          Всего за неделю: {filteredAppointments.length}
        </span>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-subtle/80 bg-surface shadow-[0_2px_24px_rgba(29,29,31,0.04)]">
        <div className="grid min-w-[980px] grid-cols-7 divide-x divide-subtle/80">
          {weekDates.map((dayIso) => {
            const parts = getDayRibbonParts(dayIso);
            const isToday = dayIso === todayDate;
            const dayAppointments = filteredAppointments.filter(
              (a) => a.date === dayIso
            );

            return (
              <div key={dayIso} className="flex min-h-[420px] flex-col">
                <button
                  type="button"
                  onClick={() => onSwitchToDay(dayIso)}
                  title="Открыть расписание на этот день"
                  className={`flex flex-col items-center gap-1 border-b border-subtle/80 px-2 py-3 text-center transition-colors hover:bg-muted/60 ${
                    isToday ? 'bg-accent text-surface hover:bg-accent-hover' : 'bg-main/40'
                  }`}
                >
                  <span
                    className={`text-[11px] font-medium ${
                      isToday ? 'text-surface/75' : 'text-secondary'
                    }`}
                  >
                    {parts.weekdayShort}
                  </span>
                  <span className="text-base font-semibold tabular-nums">
                    {parts.dayNumber} {parts.monthShort}
                  </span>
                  <span
                    className={`text-[11px] tabular-nums ${
                      isToday ? 'text-surface/75' : 'text-secondary'
                    }`}
                  >
                    {dayAppointments.length > 0
                      ? `${dayAppointments.length} зап.`
                      : 'Свободно'}
                  </span>
                </button>

                <div className="flex-1 space-y-2 p-2">
                  {dayAppointments.length === 0 ? (
                    <p className="py-8 text-center text-xs text-secondary/60">
                      Нет записей
                    </p>
                  ) : (
                    dayAppointments.map((appt) => {
                      const statusInfo = APPOINTMENT_STATUS_DISPLAY[appt.status];
                      return (
                        <button
                          key={appt.id}
                          type="button"
                          onClick={() => onSelectAppointment(appt)}
                          className="w-full rounded-xl border border-subtle/80 bg-main/60 p-2.5 text-left transition-all duration-150 hover:border-strong hover:bg-surface hover:shadow-sm active:scale-[0.98]"
                        >
                          <div className="flex items-center justify-between gap-1.5">
                            <span className="text-xs font-semibold tabular-nums text-primary">
                              {appt.startTime}–{appt.endTime}
                            </span>
                            <span
                              title={statusInfo.label}
                              className={`h-2 w-2 shrink-0 rounded-full ${DOT_COLOR[appt.status]}`}
                            />
                          </div>

                          <p className="mt-1 truncate text-xs font-semibold text-primary">
                            {appt.clientName}
                          </p>
                          <p className="truncate text-[11px] text-secondary">
                            {appt.services.map((s) => s.name).join(', ')}
                          </p>

                          <div className="mt-2 flex items-center justify-between gap-1.5 border-t border-subtle/60 pt-1.5">
                            <div className="flex min-w-0 items-center gap-1.5">
                              <SafeImage
                                src={appt.barber.photoUrl}
                                alt={appt.barber.fullName}
                                fallbackSubLabel={appt.barber.fullName}
                                portrait
                                wrapperClassName="h-4 w-4 shrink-0 overflow-hidden rounded-full bg-muted"
                                className="h-full w-full object-cover"
                              />
                              <span className="truncate text-[11px] text-secondary">
                                {appt.barber.fullName.split(' ')[0]}
                              </span>
                            </div>
                            <span className="shrink-0 text-[11px] font-semibold tabular-nums text-primary">
                              {formatPrice(appt.totalPrice)}
                            </span>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
