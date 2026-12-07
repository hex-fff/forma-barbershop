import { useEffect, useState, type FormEvent } from 'react';
import { useToast } from '../../context/ToastContext';
import { apiFetch, ApiError } from '../../lib/api';
import {
  DAY_NAMES_FULL,
  formatCountRu,
  formatIsoDateDayMonth,
  timeToMinutesSafe,
} from '../../lib/format';
import type { AdminBarber, BarberSchedule } from '../../types';
import { Button, Modal, Select } from '../ui';

interface BarberScheduleModalProps {
  barber: AdminBarber | null;
  onClose: () => void;
  onSaved: () => void;
}

function buildTimeOptions(startHour: number, endHour: number): string[] {
  const result: string[] = [];
  for (let m = startHour * 60; m <= endHour * 60; m += 30) {
    const h = Math.floor(m / 60);
    const min = m % 60;
    result.push(`${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`);
  }
  return result;
}

const START_TIME_OPTIONS = buildTimeOptions(8, 21);
const END_TIME_OPTIONS = buildTimeOptions(9, 22);

function normalizeSevenDays(existing: BarberSchedule[]): BarberSchedule[] {
  const byDay = new Map(existing.map((s) => [s.dayOfWeek, s]));
  return [0, 1, 2, 3, 4, 5, 6].map((dayOfWeek) => {
    const found = byDay.get(dayOfWeek);
    return found
      ? {
          dayOfWeek,
          isWorking: found.isWorking,
          startTime: found.startTime,
          endTime: found.endTime,
        }
      : {
          dayOfWeek,
          isWorking: dayOfWeek < 5,
          startTime: '10:00',
          endTime: '20:00',
        };
  });
}

export function BarberScheduleModal({
  barber,
  onClose,
  onSaved,
}: BarberScheduleModalProps) {
  const toast = useToast();
  const [rows, setRows] = useState<BarberSchedule[]>([]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (barber) {
      setRows(normalizeSevenDays(barber.schedules));
    }
  }, [barber]);

  const applyPreset = (workingDays: number[]) => {
    setRows((prev) =>
      prev.map((row) => ({
        ...row,
        isWorking: workingDays.includes(row.dayOfWeek),
        startTime: '10:00',
        endTime: '20:00',
      }))
    );
  };

  const updateRow = (dayOfWeek: number, patch: Partial<BarberSchedule>) => {
    setRows((prev) =>
      prev.map((r) => (r.dayOfWeek === dayOfWeek ? { ...r, ...patch } : r))
    );
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!barber) return;

    for (const row of rows) {
      if (row.isWorking) {
        const diff =
          timeToMinutesSafe(row.endTime) - timeToMinutesSafe(row.startTime);
        if (diff < 60) {
          toast.error(
            `${DAY_NAMES_FULL[row.dayOfWeek]}: смена должна быть не менее 60 минут`
          );
          return;
        }
      }
    }

    setSubmitting(true);
    try {
      const res = await apiFetch<{
        message: string;
        schedules: BarberSchedule[];
        affectedAppointmentsCount?: number;
        affectedDates?: string[];
      }>(`/api/admin/barbers/${barber.id}/schedule`, {
        method: 'PUT',
        body: JSON.stringify({
          schedules: rows.map((r) => ({
            dayOfWeek: r.dayOfWeek,
            isWorking: r.isWorking,
            startTime: r.startTime,
            endTime: r.endTime,
          })),
        }),
      });
      toast.success('График мастера обновлён');
      if (res.affectedAppointmentsCount && res.affectedAppointmentsCount > 0) {
        const datesText = (res.affectedDates ?? [])
          .slice(0, 4)
          .map(formatIsoDateDayMonth)
          .join(', ');
        const suffix =
          (res.affectedDates?.length ?? 0) > 4 ? ' и др.' : '';
        toast.info(
          `${formatCountRu(
            res.affectedAppointmentsCount,
            'будущая запись оказалась',
            'будущие записи оказались',
            'будущих записей оказались'
          )} вне нового графика${datesText ? ` (${datesText}${suffix})` : ''}`
        );
      }
      onSaved();
      onClose();
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) return;
      toast.error(
        err instanceof ApiError ? err.message : 'Не удалось сохранить график'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={barber !== null}
      onClose={onClose}
      disableClose={submitting}
      title={barber ? `График: ${barber.fullName}` : 'График работы'}
      subtitle="Режим смен по дням недели"
      maxWidthClass="max-w-xl"
    >
      {barber && (
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-2">
            <p className="text-xs font-medium text-secondary">Быстрые пресеты</p>
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="secondary"
                onClick={() => applyPreset([0, 1, 2, 3, 4])}
              >
                Пн–Пт 10:00–20:00
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => applyPreset([1, 2, 3, 4, 5])}
              >
                Вт–Сб 10:00–20:00
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => applyPreset([0, 1, 2, 3, 4, 5, 6])}
              >
                Ежедневно 10:00–20:00
              </Button>
            </div>
          </div>

          <div className="divide-y divide-subtle/70 overflow-hidden rounded-2xl border border-subtle/80 bg-main/40">
            {rows.map((row) => (
              <div
                key={row.dayOfWeek}
                className={`flex flex-wrap items-center justify-between gap-3 px-4 py-3 ${
                  row.isWorking ? 'bg-surface' : 'bg-main/60 opacity-70'
                }`}
              >
                <div className="flex min-w-[170px] items-center gap-3">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={row.isWorking}
                    aria-label={`${DAY_NAMES_FULL[row.dayOfWeek]} — рабочий день`}
                    onClick={() =>
                      updateRow(row.dayOfWeek, { isWorking: !row.isWorking })
                    }
                    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                      row.isWorking ? 'bg-accent' : 'bg-strong/70'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-surface shadow-sm transition-transform ${
                        row.isWorking ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                  <div>
                    <p className="text-sm font-semibold text-primary">
                      {DAY_NAMES_FULL[row.dayOfWeek]}
                    </p>
                    <p className="text-[11px] text-secondary">
                      {row.isWorking ? 'Рабочий день' : 'Выходной'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 tabular-nums">
                  <Select
                    size="sm"
                    wrapperClassName="w-auto"
                    aria-label={`${DAY_NAMES_FULL[row.dayOfWeek]} начало`}
                    disabled={!row.isWorking}
                    value={row.startTime}
                    onChange={(e) =>
                      updateRow(row.dayOfWeek, { startTime: e.target.value })
                    }
                    className="min-w-[92px] tabular-nums"
                  >
                    {START_TIME_OPTIONS.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </Select>

                  <span className="text-xs text-secondary">—</span>

                  <Select
                    size="sm"
                    wrapperClassName="w-auto"
                    aria-label={`${DAY_NAMES_FULL[row.dayOfWeek]} окончание`}
                    disabled={!row.isWorking}
                    value={row.endTime}
                    onChange={(e) =>
                      updateRow(row.dayOfWeek, { endTime: e.target.value })
                    }
                    className="min-w-[92px] tabular-nums"
                  >
                    {END_TIME_OPTIONS.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </Select>
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-col-reverse gap-2.5 border-t border-subtle/80 pt-4 sm:flex-row sm:justify-end">
            <Button
              variant="secondary"
              disabled={submitting}
              onClick={onClose}
            >
              Отмена
            </Button>
            <Button type="submit" isLoading={submitting}>
              Сохранить график
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
