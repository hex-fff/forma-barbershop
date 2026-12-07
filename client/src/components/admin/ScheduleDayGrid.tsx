import { Plus } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  formatPhoneDisplay,
  getCurrentMoscowMinutes,
  getMondayBasedDayIso,
  timeToMinutesSafe,
} from '../../lib/format';
import type { AdminScheduleBarber, Appointment, AppointmentStatus } from '../../types';
import { SafeImage } from '../ui';

interface ScheduleDayGridProps {
  date: string;
  todayDate: string;
  barbers: AdminScheduleBarber[];
  appointments: Appointment[];
  onSelectAppointment: (appointment: Appointment) => void;
  onSelectEmptySlot: (barberId: number, startTime: string) => void;
}

const SLOT_STEP = 30;
const ROW_HEIGHT = 52; // 52px per 30 minutes => 26px per 15 min, без перехлёстов

const BLOCK_STYLE_MAP: Record<
  AppointmentStatus,
  { card: string; bar: string }
> = {
  CONFIRMED: {
    card: 'bg-status-info-bg/95 border-status-info-text/20 text-primary hover:border-status-info-text/45',
    bar: 'bg-status-info-text',
  },
  COMPLETED: {
    card: 'bg-status-success-bg/95 border-status-success-text/20 text-primary hover:border-status-success-text/45',
    bar: 'bg-status-success-text',
  },
  CANCELLED: {
    card: 'bg-status-danger-bg/90 border-status-danger-text/20 text-primary/75 opacity-80 hover:border-status-danger-text/40',
    bar: 'bg-status-danger-text',
  },
  NO_SHOW: {
    card: 'bg-status-danger-bg/95 border-status-danger-text/20 text-primary hover:border-status-danger-text/45',
    bar: 'bg-status-danger-text',
  },
};

function minutesToHhmm(totalMin: number): string {
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function ScheduleDayGrid({
  date,
  todayDate,
  barbers,
  appointments,
  onSelectAppointment,
  onSelectEmptySlot,
}: ScheduleDayGridProps) {
  const dayOfWeek = getMondayBasedDayIso(date);
  const [nowMinutes, setNowMinutes] = useState<number>(() =>
    getCurrentMoscowMinutes()
  );

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNowMinutes(getCurrentMoscowMinutes());
    }, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const { gridStartMin, gridEndMin, timeSlots } = useMemo(() => {
    let minStart = 9 * 60;
    let maxEnd = 21 * 60;

    for (const barber of barbers) {
      const sch = barber.schedules.find((s) => s.dayOfWeek === dayOfWeek);
      if (sch && sch.isWorking) {
        minStart = Math.min(minStart, timeToMinutesSafe(sch.startTime));
        maxEnd = Math.max(maxEnd, timeToMinutesSafe(sch.endTime));
      }
    }

    for (const appt of appointments) {
      minStart = Math.min(minStart, timeToMinutesSafe(appt.startTime));
      maxEnd = Math.max(maxEnd, timeToMinutesSafe(appt.endTime));
    }

    minStart = Math.floor(minStart / SLOT_STEP) * SLOT_STEP;
    maxEnd = Math.ceil(maxEnd / SLOT_STEP) * SLOT_STEP;

    const slots: number[] = [];
    for (let t = minStart; t < maxEnd; t += SLOT_STEP) {
      slots.push(t);
    }

    return { gridStartMin: minStart, gridEndMin: maxEnd, timeSlots: slots };
  }, [barbers, appointments, dayOfWeek]);

  const showNowLine =
    date === todayDate && nowMinutes >= gridStartMin && nowMinutes <= gridEndMin;
  const nowTopPx = ((nowMinutes - gridStartMin) / SLOT_STEP) * ROW_HEIGHT;

  if (barbers.length === 0) {
    return (
      <div className="rounded-2xl border border-subtle/80 bg-surface p-10 text-center text-sm text-secondary">
        Нет мастеров для отображения в сетке.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-2xl border border-subtle/80 bg-surface shadow-[0_2px_24px_rgba(29,29,31,0.04)]">
      <div className="min-w-[680px]">
        <div className="flex border-b border-subtle/80 bg-main">
          <div className="sticky left-0 z-20 flex w-16 shrink-0 items-center justify-center border-r border-subtle/80 bg-surface py-3 text-xs font-medium text-secondary">
            Время
          </div>

          {barbers.map((barber) => {
            const sch = barber.schedules.find((s) => s.dayOfWeek === dayOfWeek);
            const isWorking = Boolean(sch?.isWorking) && barber.isActive;

            return (
              <div
                key={barber.id}
                className="flex min-w-[200px] flex-1 items-center gap-3 border-r border-subtle/80 px-4 py-3.5 last:border-r-0"
              >
                <SafeImage
                  src={barber.photoUrl}
                  alt={barber.fullName}
                  fallbackSubLabel={barber.fullName}
                  portrait
                  wrapperClassName="h-10 w-10 shrink-0 overflow-hidden rounded-full border border-subtle/80 bg-muted"
                  className="h-full w-full object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-primary">
                    {barber.fullName}
                  </p>
                  <div className="mt-0.5 flex items-center gap-2 text-xs">
                    <span className="truncate text-secondary">
                      {barber.position}
                    </span>
                    {!barber.isActive ? (
                      <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-secondary">
                        Скрыт
                      </span>
                    ) : isWorking && sch ? (
                      <span className="shrink-0 tabular-nums text-brand-warm">
                        {sch.startTime}–{sch.endTime}
                      </span>
                    ) : (
                      <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-secondary">
                        Выходной
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="relative flex">
          <div className="sticky left-0 z-10 w-16 shrink-0 border-r border-subtle/80 bg-main">
            {timeSlots.map((slotMin) => {
              const isHour = slotMin % 60 === 0;
              return (
                <div
                  key={slotMin}
                  style={{ height: ROW_HEIGHT }}
                  className="flex items-start justify-center border-b border-subtle/50 pt-1 text-[11px] tabular-nums last:border-b-0"
                >
                  <span
                    className={
                      isHour
                        ? 'font-semibold text-primary'
                        : 'text-secondary/65'
                    }
                  >
                    {minutesToHhmm(slotMin)}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="relative flex flex-1">
            {barbers.map((barber) => {
              const sch = barber.schedules.find((s) => s.dayOfWeek === dayOfWeek);
              const workStartMin = sch?.isWorking
                ? timeToMinutesSafe(sch.startTime)
                : -1;
              const workEndMin = sch?.isWorking
                ? timeToMinutesSafe(sch.endTime)
                : -1;
              const canCreateHere = barber.isActive && Boolean(sch?.isWorking);

              const barberAppointments = appointments.filter(
                (a) => a.barberId === barber.id
              );

              return (
                <div
                  key={barber.id}
                  className="relative min-w-[200px] flex-1 border-r border-subtle/80 last:border-r-0"
                >
                  {timeSlots.map((slotMin) => {
                    const isWithinShift =
                      canCreateHere &&
                      slotMin >= workStartMin &&
                      slotMin + SLOT_STEP <= workEndMin;
                    const slotLabel = minutesToHhmm(slotMin);

                    if (!isWithinShift) {
                      return (
                        <div
                          key={slotMin}
                          style={{ height: ROW_HEIGHT }}
                          className="border-b border-subtle/50 bg-muted/45 last:border-b-0"
                        />
                      );
                    }

                    return (
                      <button
                        key={slotMin}
                        type="button"
                        onClick={() => onSelectEmptySlot(barber.id, slotLabel)}
                        title={`Записать к ${barber.fullName} на ${slotLabel}`}
                        style={{ height: ROW_HEIGHT }}
                        className="group flex w-full items-center justify-center border-b border-subtle/50 text-transparent transition-colors hover:bg-muted/60 hover:text-secondary last:border-b-0 focus:outline-none focus-visible:bg-muted/80"
                      >
                        <span className="inline-flex items-center gap-1 rounded-full bg-surface/90 px-2 py-0.5 text-[11px] font-medium shadow-sm opacity-0 transition-opacity group-hover:opacity-100">
                          <Plus className="h-3 w-3" />
                          {slotLabel}
                        </span>
                      </button>
                    );
                  })}

                  {barberAppointments.map((appt) => {
                    const startMin = timeToMinutesSafe(appt.startTime);
                    const topPx =
                      ((startMin - gridStartMin) / SLOT_STEP) * ROW_HEIGHT + 1;
                    const heightPx = Math.max(
                      (appt.totalDuration / SLOT_STEP) * ROW_HEIGHT - 2,
                      22
                    );
                    const styles = BLOCK_STYLE_MAP[appt.status];
                    const servicesLabel = appt.services
                      .map((s) => s.name)
                      .join(', ');
                    const isSingleLine = appt.totalDuration <= 30;

                    return (
                      <button
                        key={appt.id}
                        type="button"
                        onClick={() => onSelectAppointment(appt)}
                        style={{ top: topPx, height: heightPx }}
                        className={`absolute inset-x-1.5 z-[5] flex flex-col justify-center overflow-hidden rounded-xl border px-2.5 py-1 pl-3.5 text-left shadow-sm transition-all duration-150 hover:z-[8] hover:shadow-md active:scale-[0.99] focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 ${
                          isSingleLine ? 'py-0.5' : 'justify-start py-1.5'
                        } ${styles.card}`}
                      >
                        <span
                          aria-hidden="true"
                          className={`absolute inset-y-1.5 left-1 w-1 rounded-full ${styles.bar}`}
                        />

                        {isSingleLine ? (
                          <div className="flex items-center justify-between gap-1.5 text-xs leading-tight">
                            <span className="truncate font-semibold">
                              {appt.clientName}
                            </span>
                            <span className="shrink-0 text-[11px] tabular-nums text-secondary">
                              {appt.startTime}
                            </span>
                          </div>
                        ) : (
                          <>
                            <div className="flex items-center justify-between gap-1.5 text-[11px] tabular-nums text-secondary">
                              <span className="font-medium text-primary/80">
                                {appt.startTime}–{appt.endTime}
                              </span>
                              <span>{appt.totalDuration} мин</span>
                            </div>
                            <p className="mt-0.5 truncate text-xs font-semibold text-primary">
                              {appt.clientName}
                            </p>
                            <p className="truncate text-[11px] text-secondary">
                              {servicesLabel}
                            </p>
                            {appt.totalDuration >= 60 && (
                              <p className="mt-auto truncate text-[10px] tabular-nums text-secondary/85">
                                {formatPhoneDisplay(appt.clientPhone)}
                              </p>
                            )}
                          </>
                        )}
                      </button>
                    );
                  })}
                </div>
              );
            })}

            {showNowLine && (
              <div
                aria-hidden="true"
                style={{ top: nowTopPx }}
                className="pointer-events-none absolute inset-x-0 z-[9] flex items-center"
              >
                <span className="-ml-1.5 h-2.5 w-2.5 rounded-full bg-brand-warm shadow-sm" />
                <div className="h-[1.5px] w-full bg-brand-warm/80" />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}