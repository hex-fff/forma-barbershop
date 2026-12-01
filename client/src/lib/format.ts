export const DAY_NAMES_SHORT = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'] as const;

export const DAY_NAMES_FULL = [
  'Понедельник',
  'Вторник',
  'Среда',
  'Четверг',
  'Пятница',
  'Суббота',
  'Воскресенье',
] as const;

const MONTHS_SHORT_RU = [
  'янв',
  'фев',
  'мар',
  'апр',
  'май',
  'июн',
  'июл',
  'авг',
  'сен',
  'окт',
  'ноя',
  'дек',
] as const;

export function formatCountRu(
  count: number,
  one: string,
  few: string,
  many: string
): string {
  const abs = Math.abs(count);
  const mod10 = abs % 10;
  const mod100 = abs % 100;
  if (mod10 === 1 && mod100 !== 11) return `${count} ${one}`;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
    return `${count} ${few}`;
  }
  return `${count} ${many}`;
}

export function formatPrice(price: number): string {
  return `${new Intl.NumberFormat('ru-RU').format(price)} ₽`;
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) {
    return `${minutes} мин`;
  }
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (mins === 0) {
    return `${hours} ч`;
  }
  return `${hours} ч ${mins} мин`;
}

export function formatDurationMinutes(minutes: number): string {
  return `${minutes} мин`;
}

export function formatIsoDateRussian(isoDate: string): string {
  const [year, month, day] = isoDate.split('-').map(Number);
  if (!year || !month || !day) return isoDate;
  const date = new Date(year, month - 1, day);
  return new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export function formatIsoDateDayMonth(isoDate: string): string {
  const [year, month, day] = isoDate.split('-').map(Number);
  if (!year || !month || !day) return isoDate;
  const date = new Date(year, month - 1, day);
  return new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'long',
  }).format(date);
}

export function formatIsoDateWeekdayRussian(isoDate: string): string {
  const [year, month, day] = isoDate.split('-').map(Number);
  if (!year || !month || !day) return isoDate;
  const date = new Date(year, month - 1, day);
  const weekdayIdx = (date.getDay() + 6) % 7;
  const weekday = DAY_NAMES_FULL[weekdayIdx] ?? '';
  const dateLabel = formatIsoDateRussian(isoDate);
  return weekday ? `${weekday}, ${dateLabel}` : dateLabel;
}

export function getDayRibbonParts(isoDate: string): {
  weekdayShort: string;
  dayNumber: string;
  monthShort: string;
} {
  const [year, month, day] = isoDate.split('-').map(Number);
  if (!year || !month || !day) {
    return { weekdayShort: '', dayNumber: isoDate, monthShort: '' };
  }
  const probe = new Date(Date.UTC(year, month - 1, day));
  const mondayBased = (probe.getUTCDay() + 6) % 7;
  return {
    weekdayShort: DAY_NAMES_SHORT[mondayBased] ?? '',
    dayNumber: String(day),
    monthShort: MONTHS_SHORT_RU[month - 1] ?? '',
  };
}

export function getTodayIsoDateMoscow(now = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Europe/Moscow',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);

  const map = new Map<string, string>();
  for (const part of parts) {
    if (part.type !== 'literal') map.set(part.type, part.value);
  }
  return `${map.get('year') ?? '2026'}-${map.get('month') ?? '01'}-${map.get('day') ?? '01'}`;
}

export function addDaysIso(isoDate: string, days: number): string {
  const [year, month, day] = isoDate.split('-').map(Number);
  if (!year || !month || !day) return isoDate;
  const next = new Date(Date.UTC(year, month - 1, day + days));
  const y = next.getUTCFullYear();
  const m = String(next.getUTCMonth() + 1).padStart(2, '0');
  const d = String(next.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getRelativeVisitHeading(
  isoDate: string,
  startTime: string,
  barberFullName: string
): string {
  const today = getTodayIsoDateMoscow();
  const tomorrow = addDaysIso(today, 1);

  let dayPhrase: string;
  if (isoDate === today) {
    dayPhrase = 'Сегодня';
  } else if (isoDate === tomorrow) {
    dayPhrase = 'Завтра';
  } else {
    dayPhrase = formatIsoDateDayMonth(isoDate);
  }

  return `${dayPhrase} в ${startTime} вас ждёт ${barberFullName}`;
}

export function getTimeOfDayGreeting(now = new Date()): string {
  const hourStr = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Europe/Moscow',
    hour: '2-digit',
    hour12: false,
    hourCycle: 'h23',
  }).format(now);
  const hour = Number(hourStr === '24' ? '0' : hourStr);

  if (hour >= 5 && hour <= 11) return 'Доброе утро';
  if (hour >= 12 && hour <= 17) return 'Добрый день';
  if (hour >= 18 && hour <= 22) return 'Добрый вечер';
  return 'Доброй ночи';
}

export function formatTimestampRussian(isoTimestamp: string): string {
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) return isoTimestamp;
  return new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export function formatPhoneDisplay(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 11 && (digits.startsWith('7') || digits.startsWith('8'))) {
    const n = digits.slice(1);
    return `+7 (${n.slice(0, 3)}) ${n.slice(3, 6)}-${n.slice(6, 8)}-${n.slice(8, 10)}`;
  }
  return phone;
}

export function timeToMinutesSafe(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return 0;
  return h * 60 + m;
}

export function getMondayBasedDayIso(isoDate: string): number {
  const [year, month, day] = isoDate.split('-').map(Number);
  if (!year || !month || !day) return 0;
  const utcDay = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  return (utcDay + 6) % 7;
}

export function getWeekRangeLabel(startIso: string, endIso: string): string {
  const start = getDayRibbonParts(startIso);
  const end = getDayRibbonParts(endIso);
  return `${start.dayNumber} ${start.monthShort} — ${end.dayNumber} ${end.monthShort}`;
}

export function getCurrentMoscowMinutes(now = new Date()): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Europe/Moscow',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    hourCycle: 'h23',
  }).formatToParts(now);
  const map = new Map(parts.map((p) => [p.type, p.value]));
  const rawH = map.get('hour') ?? '00';
  const h = Number(rawH === '24' ? '0' : rawH);
  const m = Number(map.get('minute') ?? '0');
  return h * 60 + m;
}
