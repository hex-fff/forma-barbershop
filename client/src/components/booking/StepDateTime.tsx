import { ArrowLeft, ArrowRight, CalendarX2, Clock } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { apiFetch } from '../../lib/api';
import {
  formatDurationMinutes,
  formatIsoDateWeekdayRussian,
  getDayRibbonParts,
} from '../../lib/format';
import type {
  AvailableDaySummary,
  AvailableDaysResponse,
  AvailableSlot,
  AvailableSlotsResponse,
  SlotPeriod,
} from '../../types';
import { Button, Card } from '../ui';

interface StepDateTimeProps {
  selectedServiceIds: number[];
  selectedBarberId: number | null;
  selectedDate: string | null;
  selectedSlot: AvailableSlot | null;
  refreshNonce: number;
  onSelectDate: (date: string) => void;
  onSelectSlot: (slot: AvailableSlot | null) => void;
  onBack: () => void;
  onNext: () => void;
}

const PERIOD_META: Array<{ key: SlotPeriod; label: string; hint: string }> = [
  { key: 'morning', label: 'Утро', hint: 'до 12:00' },
  { key: 'afternoon', label: 'День', hint: '12:00 — 17:00' },
  { key: 'evening', label: 'Вечер', hint: 'после 17:00' },
];

export function StepDateTime({
  selectedServiceIds,
  selectedBarberId,
  selectedDate,
  selectedSlot,
  refreshNonce,
  onSelectDate,
  onSelectSlot,
  onBack,
  onNext,
}: StepDateTimeProps) {
  const [days, setDays] = useState<AvailableDaySummary[]>([]);
  const [nearestAvailableDate, setNearestAvailableDate] = useState<string | null>(
    null
  );
  const [daysLoading, setDaysLoading] = useState(true);
  const [daysError, setDaysError] = useState<string | null>(null);

  const [slotsData, setSlotsData] = useState<AvailableSlotsResponse | null>(null);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [slotsError, setSlotsError] = useState<string | null>(null);

  const selectedDateRef = useRef(selectedDate);
  selectedDateRef.current = selectedDate;

  const selectedSlotRef = useRef(selectedSlot);
  selectedSlotRef.current = selectedSlot;

  const onSelectDateRef = useRef(onSelectDate);
  onSelectDateRef.current = onSelectDate;

  const onSelectSlotRef = useRef(onSelectSlot);
  onSelectSlotRef.current = onSelectSlot;

  const dayButtonRefs = useRef<Map<string, HTMLButtonElement>>(new Map());

  const serviceIdsParam = selectedServiceIds.join(',');

  const loadDays = useCallback(async () => {
    if (!serviceIdsParam) return;
    setDaysLoading(true);
    setDaysError(null);
    try {
      const qs = new URLSearchParams({
        serviceIds: serviceIdsParam,
        days: '14',
      });
      if (selectedBarberId !== null) {
        qs.set('barberId', String(selectedBarberId));
      }

      const res = await apiFetch<AvailableDaysResponse>(
        `/api/slots/days?${qs.toString()}`,
        { skipAuthEvent: true }
      );

      setDays(res.days);
      setNearestAvailableDate(res.nearestAvailableDate);

      const currentSelected = selectedDateRef.current;
      const currentDayEntry = res.days.find((d) => d.date === currentSelected);
      const nextDate =
        currentDayEntry && currentDayEntry.hasSlots
          ? currentDayEntry.date
          : (res.nearestAvailableDate ?? res.days[0]?.date ?? null);

      if (nextDate && nextDate !== currentSelected) {
        onSelectDateRef.current(nextDate);
      }
    } catch (err) {
      setDaysError(
        err instanceof Error
          ? err.message
          : 'Не удалось загрузить календарь доступных дней'
      );
    } finally {
      setDaysLoading(false);
    }
  }, [serviceIdsParam, selectedBarberId]);

  useEffect(() => {
    void loadDays();
  }, [loadDays, refreshNonce]);

  const loadSlotsForDate = useCallback(
    async (date: string) => {
      if (!serviceIdsParam) return;
      setSlotsLoading(true);
      setSlotsError(null);
      try {
        const qs = new URLSearchParams({
          date,
          serviceIds: serviceIdsParam,
        });
        if (selectedBarberId !== null) {
          qs.set('barberId', String(selectedBarberId));
        }

        const res = await apiFetch<AvailableSlotsResponse>(
          `/api/slots?${qs.toString()}`,
          { skipAuthEvent: true }
        );
        setSlotsData(res);

        const currentSlot = selectedSlotRef.current;
        if (currentSlot) {
          const stillValid = res.slots.find((s) => s.time === currentSlot.time);
          if (!stillValid) {
            onSelectSlotRef.current(null);
          } else if (
            stillValid.endTime !== currentSlot.endTime ||
            stillValid.availableBarberIds.length !==
              currentSlot.availableBarberIds.length
          ) {
            onSelectSlotRef.current(stillValid);
          }
        }
      } catch (err) {
        setSlotsError(
          err instanceof Error
            ? err.message
            : 'Не удалось загрузить свободное время'
        );
      } finally {
        setSlotsLoading(false);
      }
    },
    [serviceIdsParam, selectedBarberId]
  );

  useEffect(() => {
    if (!selectedDate) return;
    void loadSlotsForDate(selectedDate);
  }, [selectedDate, loadSlotsForDate, refreshNonce]);

  useEffect(() => {
    if (!selectedDate || daysLoading) return;
    const btn = dayButtonRefs.current.get(selectedDate);
    btn?.scrollIntoView({
      behavior: 'smooth',
      inline: 'center',
      block: 'nearest',
    });
  }, [selectedDate, daysLoading]);

  const groupedSlots = useMemo(() => {
    const slots = slotsData?.slots ?? [];
    return PERIOD_META.map((period) => ({
      ...period,
      items: slots.filter((slot) => slot.period === period.key),
    })).filter((group) => group.items.length > 0);
  }, [slotsData]);

  const handleDateClick = (day: AvailableDaySummary) => {
    if (!day.hasSlots || day.date === selectedDate) return;
    onSelectSlot(null);
    onSelectDate(day.date);
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold tracking-[-0.025em] text-primary">
          Выберите дату и время
        </h2>
        <p className="mt-1 text-sm text-secondary">
          Свободные окна отмечены точкой. После выбора вы увидите точное время
          окончания визита.
        </p>
      </div>

      {daysLoading ? (
        <div className="flex gap-2.5 overflow-hidden">
          {Array.from({ length: 7 }).map((_, idx) => (
            <div
              key={idx}
              className="skeleton-shimmer h-24 w-[68px] shrink-0 rounded-2xl border border-subtle/80"
            />
          ))}
        </div>
      ) : daysError ? (
        <Card padding="lg" className="text-center">
          <p className="text-sm text-status-danger-text">{daysError}</p>
          <div className="mt-4">
            <Button variant="secondary" size="sm" onClick={() => void loadDays()}>
              Повторить
            </Button>
          </div>
        </Card>
      ) : (
        <>
          <div className="no-scrollbar -mx-1 flex snap-x snap-proximity gap-2.5 overflow-x-auto px-1 py-1">
            {days.map((day) => {
              const isSelected = day.date === selectedDate;
              const { weekdayShort, dayNumber, monthShort } = getDayRibbonParts(
                day.date
              );

              return (
                <button
                  key={day.date}
                  ref={(el) => {
                    if (el) {
                      dayButtonRefs.current.set(day.date, el);
                    } else {
                      dayButtonRefs.current.delete(day.date);
                    }
                  }}
                  type="button"
                  disabled={!day.hasSlots}
                  onClick={() => handleDateClick(day)}
                  className={`flex min-w-[68px] shrink-0 snap-center flex-col items-center rounded-2xl border px-3 py-3 text-center transition-all duration-200 ease-out-expo ${
                    isSelected
                      ? 'border-accent bg-accent text-surface shadow-[0_6px_18px_rgba(29,29,31,0.14)]'
                      : day.hasSlots
                        ? 'border-subtle/80 bg-surface text-primary hover:border-strong active:scale-[0.97]'
                        : 'cursor-not-allowed border-subtle/50 bg-main text-secondary opacity-45'
                  }`}
                >
                  <span
                    className={`text-[11px] font-medium ${
                      isSelected ? 'text-surface/75' : 'text-secondary'
                    }`}
                  >
                    {weekdayShort}
                  </span>
                  <span className="mt-1 text-lg font-semibold leading-none tabular-nums">
                    {dayNumber}
                  </span>
                  <span
                    className={`mt-1 text-[11px] ${
                      isSelected ? 'text-surface/80' : 'text-secondary'
                    }`}
                  >
                    {monthShort}
                  </span>
                  <span
                    aria-hidden="true"
                    className={`mt-2 h-1.5 w-1.5 rounded-full ${
                      day.hasSlots
                        ? isSelected
                          ? 'bg-surface'
                          : 'bg-brand-warm'
                        : 'bg-transparent'
                    }`}
                  />
                </button>
              );
            })}
          </div>

          {selectedDate && (
            <div className="flex items-center justify-between border-b border-subtle/80 pb-3">
              <p className="text-sm font-semibold text-primary">
                {formatIsoDateWeekdayRussian(selectedDate)}
              </p>
              {slotsData && slotsData.slots.length > 0 && !slotsLoading && (
                <span className="text-xs tabular-nums text-secondary">
                  Свободных окон: {slotsData.slots.length}
                </span>
              )}
            </div>
          )}

          {slotsLoading ? (
            <div className="space-y-6 py-1" aria-label="Загружаем свободные окна">
              {[4, 5, 4].map((count, groupIdx) => (
                <div key={groupIdx} className="space-y-3">
                  <div className="skeleton-shimmer h-4 w-28 rounded-md" />
                  <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-5">
                    {Array.from({ length: count }).map((_, pillIdx) => (
                      <div
                        key={pillIdx}
                        className="skeleton-shimmer h-11 rounded-xl border border-subtle/60"
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : slotsError ? (
            <Card padding="lg" className="text-center">
              <p className="text-sm text-status-danger-text">{slotsError}</p>
              <div className="mt-4">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => selectedDate && void loadSlotsForDate(selectedDate)}
                >
                  Повторить
                </Button>
              </div>
            </Card>
          ) : groupedSlots.length === 0 ? (
            <Card padding="lg" className="text-center">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-muted text-secondary">
                <CalendarX2 className="h-5 w-5" />
              </div>
              <h3 className="mt-3 text-base font-semibold text-primary">
                {slotsData?.reason || 'На этот день все окна заняты'}
              </h3>
              <p className="mx-auto mt-1 max-w-md text-sm text-secondary">
                {nearestAvailableDate && nearestAvailableDate !== selectedDate
                  ? `Ближайшее свободное время есть ${formatIsoDateWeekdayRussian(nearestAvailableDate).toLowerCase()}.`
                  : 'Попробуйте выбрать другой день или переключиться на любого свободного мастера.'}
              </p>
              {nearestAvailableDate && nearestAvailableDate !== selectedDate && (
                <div className="mt-5">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      onSelectSlot(null);
                      onSelectDate(nearestAvailableDate);
                    }}
                  >
                    Перейти к ближайшему свободному дню
                  </Button>
                </div>
              )}
            </Card>
          ) : (
            <div key={selectedDate} className="animate-fade-in space-y-6">
              {groupedSlots.map((group) => (
                <div key={group.key} className="space-y-3">
                  <div className="flex items-baseline gap-2">
                    <h3 className="text-sm font-semibold text-primary">
                      {group.label}
                    </h3>
                    <span className="text-xs tabular-nums text-secondary">
                      {group.hint}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-5">
                    {group.items.map((slot) => {
                      const isSelected = selectedSlot?.time === slot.time;

                      return (
                        <button
                          key={slot.time}
                          type="button"
                          onClick={() => onSelectSlot(slot)}
                          aria-pressed={isSelected}
                          className={`flex h-11 items-center justify-center rounded-xl border text-sm font-semibold tabular-nums transition-all duration-200 ease-out-expo active:scale-[0.97] focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 ${
                            isSelected
                              ? 'border-accent bg-accent text-surface shadow-[0_4px_14px_rgba(29,29,31,0.16)]'
                              : 'border-subtle/80 bg-surface text-primary hover:border-strong hover:bg-muted/50'
                          }`}
                        >
                          {slot.time}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}

              {selectedSlot && slotsData && (
                <div className="animate-fade-in flex items-center gap-2.5 rounded-2xl border border-subtle/80 bg-muted/70 px-4 py-3 text-sm text-primary">
                  <Clock className="h-4 w-4 shrink-0 text-brand-warm" />
                  <span className="tabular-nums">
                    Визит займёт{' '}
                    <strong>
                      {formatDurationMinutes(slotsData.totalDuration)}
                    </strong>
                    : с <strong>{selectedSlot.time}</strong> до{' '}
                    <strong>{selectedSlot.endTime}</strong>
                  </span>
                </div>
              )}
            </div>
          )}
        </>
      )}

      <div className="flex items-center justify-between gap-3 border-t border-subtle/80 pt-5">
        <Button variant="secondary" size="lg" onClick={onBack}>
          <span className="inline-flex items-center gap-2">
            <ArrowLeft className="h-4 w-4" />
            Назад
          </span>
        </Button>
        <Button size="lg" disabled={!selectedSlot} onClick={onNext}>
          <span className="inline-flex items-center gap-2">
            Перейти к подтверждению
            <ArrowRight className="h-4 w-4" />
          </span>
        </Button>
      </div>
    </div>
  );
}