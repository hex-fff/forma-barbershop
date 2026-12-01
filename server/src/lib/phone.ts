import { AppError } from './errors';

export const PHONE_VALIDATION_ERROR =
  'Некорректный номер телефона. Укажите российский номер в формате +7 (999) 000-00-00';

/**
 * Приводит номер телефона к единому формату +7XXXXXXXXXX (12 символов).
 * Возвращает null, если номер невалиден.
 */
export function tryNormalizePhone(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) {
    return null;
  }

  const digits = trimmed.replace(/\D/g, '');

  if (digits.length === 11 && (digits.startsWith('7') || digits.startsWith('8'))) {
    return `+7${digits.slice(1)}`;
  }

  if (digits.length === 10 && !trimmed.startsWith('+')) {
    return `+7${digits}`;
  }

  return null;
}

/**
 * Нормализует телефон и выбрасывает AppError (400), если номер невалиден.
 */
export function normalizePhone(raw: string): string {
  const normalized = tryNormalizePhone(raw);
  if (!normalized) {
    throw new AppError(400, PHONE_VALIDATION_ERROR);
  }
  return normalized;
}
