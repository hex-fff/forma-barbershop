import type { Prisma } from '@prisma/client';
import {
  addDaysToIsoDate,
  getLocalDateTimeStrings,
  getMondayBasedDayFromIsoDate,
  minutesToTime,
  parseIsoDateParts,
  timeToMinutes,
} from './domain';
import { AppError } from './errors';
import { prisma } from './prisma';

export const SLOT_STEP_MINUTES = 30;
export const MIN_BOOKING_LEAD_MINUTES = 15;

export type SlotPeriod = 'morning' | 'afternoon' | 'evening';

export interface AvailableSlot {
  time: string;
  endTime: string;
  availableBarberIds: number[];
  period: SlotPeriod;
}

export interface AvailableSlotsResult {
  date: string;
  totalDuration: number;
  totalPrice: number;
  slots: AvailableSlot[];
  reason?: string;
}

export interface AvailableDaySummary {
  date: string;
  dayOfWeek: number;
  hasSlots: boolean;
  slotsCount: number;
}

export interface AvailableDaysResult {
  days: AvailableDaySummary[];
  nearestAvailableDate: string | null;
  todayDate: string;
}

export interface GetAvailableSlotsParams {
  date: string;
  serviceIds: number[];
  barberId?: number | null;
  excludeAppointmentId?: number;
  tx?: Prisma.TransactionClient;
}

export interface GetAvailableDaysParams {
  fromDate?: string;
  days?: number;
  serviceIds: number[];
  barberId?: number | null;
  excludeAppointmentId?: number;
  tx?: Prisma.TransactionClient;
}

interface EligibleBarberContext {
  id: number;
  schedulesByDay: Map<number, { startMin: number; endMin: number }>;
}

interface AppointmentInterval {
  startMin: number;
  endMin: number;
}

function getSlotPeriod(minutesFromMidnight: number): SlotPeriod {
  if (minutesFromMidnight < 12 * 60) return 'morning';
  if (minutesFromMidnight < 17 * 60) return 'afternoon';
  return 'evening';
}

function normalizeUniqueServiceIds(serviceIds: number[]): number[] {
  const unique = Array.from(new Set(serviceIds));
  if (
    unique.length === 0 ||
    unique.some((id) => !Number.isSafeInteger(id) || id <= 0)
  ) {
    throw new AppError(400, 'Выберите хотя бы одну корректную услугу');
  }
  return unique;
}

export async function loadActiveServicesSummary(
  db: Prisma.TransactionClient | typeof prisma,
  serviceIds: number[]
): Promise<{
  uniqueServiceIds: number[];
  services: Array<{
    id: number;
    name: string;
    category: string;
    price: number;
    durationMinutes: number;
  }>;
  totalDuration: number;
  totalPrice: number;
}> {
  const uniqueServiceIds = normalizeUniqueServiceIds(serviceIds);

  const services = await db.service.findMany({
    where: {
      id: { in: uniqueServiceIds },
      isActive: true,
    },
    select: {
      id: true,
      name: true,
      category: true,
      price: true,
      durationMinutes: true,
    },
  });

  if (services.length !== uniqueServiceIds.length) {
    throw new AppError(400, 'Одна или несколько выбранных услуг недоступны');
  }

  const byId = new Map(services.map((s) => [s.id, s]));
  const orderedServices = uniqueServiceIds.map((id) => byId.get(id)!);
  const totalDuration = orderedServices.reduce(
    (sum, s) => sum + s.durationMinutes,
    0
  );
  const totalPrice = orderedServices.reduce((sum, s) => sum + s.price, 0);

  return {
    uniqueServiceIds,
    services: orderedServices,
    totalDuration,
    totalPrice,
  };
}

async function loadEligibleBarbers(
  db: Prisma.TransactionClient | typeof prisma,
  uniqueServiceIds: number[],
  barberId?: number | null
): Promise<{
  barbers: EligibleBarberContext[];
  reason?: string;
}> {
  if (barberId !== null && barberId !== undefined) {
    const barber = await db.barber.findUnique({
      where: { id: barberId },
      include: {
        barberServices: {
          select: { serviceId: true },
        },
        schedules: {
          where: { isWorking: true },
          select: {
            dayOfWeek: true,
            startTime: true,
            endTime: true,
          },
        },
      },
    });

    if (!barber || !barber.isActive) {
      throw new AppError(404, 'Мастер не найден');
    }

    const supportedIds = new Set(barber.barberServices.map((bs) => bs.serviceId));
    const performsAll = uniqueServiceIds.every((id) => supportedIds.has(id));
    if (!performsAll) {
      return {
        barbers: [],
        reason: 'Мастер не выполняет выбранный набор услуг',
      };
    }

    const schedulesByDay = new Map<number, { startMin: number; endMin: number }>();
    for (const sch of barber.schedules) {
      schedulesByDay.set(sch.dayOfWeek, {
        startMin: timeToMinutes(sch.startTime),
        endMin: timeToMinutes(sch.endTime),
      });
    }

    return {
      barbers: [{ id: barber.id, schedulesByDay }],
    };
  }

  const activeBarbers = await db.barber.findMany({
    where: {
      isActive: true,
      AND: uniqueServiceIds.map((serviceId) => ({
        barberServices: {
          some: { serviceId },
        },
      })),
    },
    orderBy: { id: 'asc' },
    include: {
      schedules: {
        where: { isWorking: true },
        select: {
          dayOfWeek: true,
          startTime: true,
          endTime: true,
        },
      },
    },
  });

  if (activeBarbers.length === 0) {
    return {
      barbers: [],
      reason: 'Нет мастеров, выполняющих весь выбранный набор услуг',
    };
  }

  const barbers: EligibleBarberContext[] = activeBarbers.map((barber) => {
    const schedulesByDay = new Map<number, { startMin: number; endMin: number }>();
    for (const sch of barber.schedules) {
      schedulesByDay.set(sch.dayOfWeek, {
        startMin: timeToMinutes(sch.startTime),
        endMin: timeToMinutes(sch.endTime),
      });
    }
    return {
      id: barber.id,
      schedulesByDay,
    };
  });

  return { barbers };
}

function computeSlotsForSingleDay(params: {
  date: string;
  dayOfWeek: number;
  todayDate: string;
  currentTimeMinutes: number;
  totalDuration: number;
  barbers: EligibleBarberContext[];
  intervalsByBarberAndDate: Map<string, AppointmentInterval[]>;
}): AvailableSlot[] {
  const {
    date,
    dayOfWeek,
    todayDate,
    currentTimeMinutes,
    totalDuration,
    barbers,
    intervalsByBarberAndDate,
  } = params;

  const minAllowedStart =
    date === todayDate ? currentTimeMinutes + MIN_BOOKING_LEAD_MINUTES : -Infinity;

  const barbersBySlotStart = new Map<number, number[]>();

  for (const barber of barbers) {
    const schedule = barber.schedulesByDay.get(dayOfWeek);
    if (!schedule) continue;

    const { startMin: workStartMin, endMin: workEndMin } = schedule;
    if (workEndMin - workStartMin < totalDuration) continue;

    const busyIntervals = intervalsByBarberAndDate.get(`${barber.id}|${date}`) ?? [];

    for (
      let slotStart = workStartMin;
      slotStart + totalDuration <= workEndMin;
      slotStart += SLOT_STEP_MINUTES
    ) {
      if (slotStart < minAllowedStart) {
        continue;
      }

      const slotEnd = slotStart + totalDuration;
      const hasOverlap = busyIntervals.some(
        (appt) => slotStart < appt.endMin && slotEnd > appt.startMin
      );

      if (!hasOverlap) {
        const list = barbersBySlotStart.get(slotStart);
        if (list) {
          list.push(barber.id);
        } else {
          barbersBySlotStart.set(slotStart, [barber.id]);
        }
      }
    }
  }

  const sortedStarts = Array.from(barbersBySlotStart.keys()).sort((a, b) => a - b);

  return sortedStarts.map((slotStart) => ({
    time: minutesToTime(slotStart),
    endTime: minutesToTime(slotStart + totalDuration),
    availableBarberIds: barbersBySlotStart.get(slotStart) ?? [],
    period: getSlotPeriod(slotStart),
  }));
}

async function fetchIntervalsByBarberAndDate(
  db: Prisma.TransactionClient | typeof prisma,
  barberIds: number[],
  fromDate: string,
  toDate: string,
  excludeAppointmentId?: number
): Promise<Map<string, AppointmentInterval[]>> {
  const map = new Map<string, AppointmentInterval[]>();
  if (barberIds.length === 0) return map;

  const appointments = await db.appointment.findMany({
    where: {
      barberId: { in: barberIds },
      date:
        fromDate === toDate
          ? fromDate
          : {
              gte: fromDate,
              lte: toDate,
            },
      status: { not: 'CANCELLED' },
      ...(excludeAppointmentId !== undefined
        ? { id: { not: excludeAppointmentId } }
        : {}),
    },
    select: {
      barberId: true,
      date: true,
      startTime: true,
      endTime: true,
    },
  });

  for (const appt of appointments) {
    const key = `${appt.barberId}|${appt.date}`;
    const interval: AppointmentInterval = {
      startMin: timeToMinutes(appt.startTime),
      endMin: timeToMinutes(appt.endTime),
    };
    const existing = map.get(key);
    if (existing) {
      existing.push(interval);
    } else {
      map.set(key, [interval]);
    }
  }

  return map;
}

export async function getAvailableSlots(
  params: GetAvailableSlotsParams
): Promise<AvailableSlotsResult> {
  const { date, serviceIds, barberId = null, excludeAppointmentId, tx } = params;
  const db = tx ?? prisma;

  parseIsoDateParts(date);
  const { todayDate, currentTime } = getLocalDateTimeStrings();
  if (date < todayDate) {
    throw new AppError(400, 'Нельзя выбрать прошедшую дату');
  }

  const { uniqueServiceIds, totalDuration, totalPrice } =
    await loadActiveServicesSummary(db, serviceIds);

  const { barbers, reason } = await loadEligibleBarbers(
    db,
    uniqueServiceIds,
    barberId
  );

  if (barbers.length === 0) {
    return {
      date,
      totalDuration,
      totalPrice,
      slots: [],
      ...(reason ? { reason } : {}),
    };
  }

  const dayOfWeek = getMondayBasedDayFromIsoDate(date);
  const workingBarbers = barbers.filter((b) => b.schedulesByDay.has(dayOfWeek));
  if (workingBarbers.length === 0) {
    return {
      date,
      totalDuration,
      totalPrice,
      slots: [],
      reason:
        barberId !== null
          ? 'В выбранный день у мастера выходной'
          : 'В выбранный день нет работающих мастеров',
    };
  }

  const intervalsByBarberAndDate = await fetchIntervalsByBarberAndDate(
    db,
    workingBarbers.map((b) => b.id),
    date,
    date,
    excludeAppointmentId
  );

  const slots = computeSlotsForSingleDay({
    date,
    dayOfWeek,
    todayDate,
    currentTimeMinutes: timeToMinutes(currentTime),
    totalDuration,
    barbers: workingBarbers,
    intervalsByBarberAndDate,
  });

  return {
    date,
    totalDuration,
    totalPrice,
    slots,
  };
}

export async function getAvailableDays(
  params: GetAvailableDaysParams
): Promise<AvailableDaysResult> {
  const {
    fromDate,
    days = 14,
    serviceIds,
    barberId = null,
    excludeAppointmentId,
    tx,
  } = params;
  const db = tx ?? prisma;

  const { todayDate, currentTime } = getLocalDateTimeStrings();
  const startDate = fromDate ?? todayDate;
  parseIsoDateParts(startDate);

  if (startDate < todayDate) {
    throw new AppError(400, 'Нельзя выбрать прошедшую дату');
  }

  if (!Number.isInteger(days) || days < 1 || days > 31) {
    throw new AppError(400, 'Количество дней должно быть от 1 до 31');
  }

  const { uniqueServiceIds, totalDuration } = await loadActiveServicesSummary(
    db,
    serviceIds
  );

  const { barbers } = await loadEligibleBarbers(db, uniqueServiceIds, barberId);

  const toDate = addDaysToIsoDate(startDate, days - 1);
  const intervalsByBarberAndDate = await fetchIntervalsByBarberAndDate(
    db,
    barbers.map((b) => b.id),
    startDate,
    toDate,
    excludeAppointmentId
  );

  const currentTimeMinutes = timeToMinutes(currentTime);
  const daySummaries: AvailableDaySummary[] = [];

  for (let offset = 0; offset < days; offset++) {
    const date = addDaysToIsoDate(startDate, offset);
    const dayOfWeek = getMondayBasedDayFromIsoDate(date);
    const daySlots = computeSlotsForSingleDay({
      date,
      dayOfWeek,
      todayDate,
      currentTimeMinutes,
      totalDuration,
      barbers,
      intervalsByBarberAndDate,
    });

    daySummaries.push({
      date,
      dayOfWeek,
      hasSlots: daySlots.length > 0,
      slotsCount: daySlots.length,
    });
  }

  const nearestAvailableDate =
    daySummaries.find((d) => d.hasSlots)?.date ?? null;

  return {
    days: daySummaries,
    nearestAvailableDate,
    todayDate,
  };
}
