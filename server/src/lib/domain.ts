import { AppError } from './errors';

export const PREFERRED_CATEGORY_ORDER = [
  'Стрижки',
  'Оформление бороды',
  'Комплексы',
] as const;

export function getSalonTimeZone(): string {
  return process.env.SALON_TIMEZONE || 'Europe/Moscow';
}

export function parsePositiveIntId(
  raw: string,
  errorMessage = 'Некорректный идентификатор'
): number {
  if (!/^\d+$/.test(raw)) {
    throw new AppError(400, errorMessage);
  }
  const id = Number(raw);
  if (!Number.isSafeInteger(id) || id <= 0) {
    throw new AppError(400, errorMessage);
  }
  return id;
}

export function computeBarberRating(reviews: { rating: number }[]): {
  rating: number | null;
  reviewCount: number;
} {
  const reviewCount = reviews.length;
  if (reviewCount === 0) {
    return { rating: null, reviewCount: 0 };
  }
  const sum = reviews.reduce((acc, item) => acc + item.rating, 0);
  const rating = Math.round((sum / reviewCount) * 10) / 10;
  return { rating, reviewCount };
}

/**
 * Возвращает текущие дату (YYYY-MM-DD) и время (HH:MM) в часовом поясе салона,
 * независимо от системного TZ сервера.
 */
export function getLocalDateTimeStrings(now = new Date()): {
  todayDate: string;
  currentTime: string;
} {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: getSalonTimeZone(),
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    hourCycle: 'h23',
  });

  const parts = formatter.formatToParts(now);
  const map = new Map<string, string>();
  for (const part of parts) {
    if (part.type !== 'literal') {
      map.set(part.type, part.value);
    }
  }

  const year = map.get('year') ?? '1970';
  const month = map.get('month') ?? '01';
  const day = map.get('day') ?? '01';
  const rawHour = map.get('hour') ?? '00';
  const hour = rawHour === '24' ? '00' : rawHour;
  const minute = map.get('minute') ?? '00';

  return {
    todayDate: `${year}-${month}-${day}`,
    currentTime: `${hour}:${minute}`,
  };
}

export function parseIsoDateParts(isoDate: string): {
  year: number;
  month: number;
  day: number;
} {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) {
    throw new AppError(400, 'Некорректный формат даты (ожидается ГГГГ-ММ-ДД)');
  }

  const [year, month, day] = isoDate.split('-').map(Number);
  const probe = new Date(Date.UTC(year, month - 1, day));
  if (
    probe.getUTCFullYear() !== year ||
    probe.getUTCMonth() !== month - 1 ||
    probe.getUTCDate() !== day
  ) {
    throw new AppError(400, 'Некорректная календарная дата');
  }

  return { year, month, day };
}

/**
 * Возвращает день недели в формате 0 = Пн ... 6 = Вс по строке YYYY-MM-DD без влияния TZ.
 */
export function getMondayBasedDayFromIsoDate(isoDate: string): number {
  const { year, month, day } = parseIsoDateParts(isoDate);
  const utcDay = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  return (utcDay + 6) % 7;
}

export function timeToMinutes(hhmm: string): number {
  const match = /^(\d{2}):(\d{2})$/.exec(hhmm);
  if (!match) {
    throw new AppError(400, 'Некорректный формат времени (ожидается ЧЧ:ММ)');
  }
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 24 || minutes > 59 || (hours === 24 && minutes > 0)) {
    throw new AppError(400, 'Некорректное значение времени');
  }
  return hours * 60 + minutes;
}

export function minutesToTime(totalMinutes: number): string {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

export function addDaysToIsoDate(isoDate: string, days: number): string {
  const { year, month, day } = parseIsoDateParts(isoDate);
  const next = new Date(Date.UTC(year, month - 1, day + days));
  const y = next.getUTCFullYear();
  const m = String(next.getUTCMonth() + 1).padStart(2, '0');
  const d = String(next.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function sortCategories(categories: Iterable<string>): string[] {
  const unique = Array.from(new Set(categories));
  return unique.sort((a, b) => {
    const idxA = PREFERRED_CATEGORY_ORDER.indexOf(
      a as (typeof PREFERRED_CATEGORY_ORDER)[number]
    );
    const idxB = PREFERRED_CATEGORY_ORDER.indexOf(
      b as (typeof PREFERRED_CATEGORY_ORDER)[number]
    );
    if (idxA !== -1 && idxB !== -1) return idxA - idxB;
    if (idxA !== -1) return -1;
    if (idxB !== -1) return 1;
    return a.localeCompare(b, 'ru');
  });
}
