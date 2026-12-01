import {
  forwardRef,
  type ChangeEvent,
  type InputHTMLAttributes,
  type KeyboardEvent,
} from 'react';
import { Input } from './Input';

export interface PhoneInputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'type'> {
  label?: string;
  error?: string;
  hint?: string;
  value: string;
  onChange: (value: string) => void;
}

/**
 * Извлекает до 10 национальных цифр РФ-номера из произвольной строки.
 * Не отбрасывает одиночные 7 или 8 при обычном ручном наборе с начала поля,
 * удаляя код страны только при префиксе +7, "8 " / "8(" или 11-значной вставке.
 */
export function extractPhoneDigits(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';

  const digits = trimmed.replace(/\D/g, '');
  if (!digits) return '';

  if (trimmed.startsWith('+7')) {
    return digits.slice(1, 11);
  }

  if (/^8[\s(-]/.test(trimmed)) {
    return digits.slice(1, 11);
  }

  if (digits.length === 11 && (digits.startsWith('7') || digits.startsWith('8'))) {
    return digits.slice(1, 11);
  }

  return digits.slice(0, 10);
}

/**
 * Форматирует 10 цифр в маску +7 (999) 000-00-00.
 */
export function formatPhoneMask(digitsInput: string): string {
  const digits = digitsInput.replace(/\D/g, '').slice(0, 10);
  if (!digits) return '';

  let result = '+7';
  if (digits.length > 0) {
    result += ` (${digits.slice(0, 3)}`;
  }
  if (digits.length >= 3) {
    result += ')';
  }
  if (digits.length > 3) {
    result += ` ${digits.slice(3, 6)}`;
  }
  if (digits.length > 6) {
    result += `-${digits.slice(6, 8)}`;
  }
  if (digits.length > 8) {
    result += `-${digits.slice(8, 10)}`;
  }

  return result;
}

export function isPhoneComplete(value: string): boolean {
  return extractPhoneDigits(value).length === 10;
}

export const PhoneInput = forwardRef<HTMLInputElement, PhoneInputProps>(
  (
    {
      value,
      onChange,
      onKeyDown,
      placeholder = '+7 (999) 000-00-00',
      label = 'Номер телефона',
      ...props
    },
    ref
  ) => {
    const displayValue = formatPhoneMask(extractPhoneDigits(value));

    const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
      const nextRaw = e.target.value;
      const digits = extractPhoneDigits(nextRaw);
      onChange(formatPhoneMask(digits));
    };

    const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'Backspace') {
        const input = e.currentTarget;
        const start = input.selectionStart;
        const end = input.selectionEnd;

        if (start !== null && end !== null && start === end && start > 0) {
          const charBefore = input.value[start - 1];
          if (charBefore && !/\d/.test(charBefore)) {
            e.preventDefault();
            const digits = extractPhoneDigits(input.value);
            if (digits.length > 0) {
              onChange(formatPhoneMask(digits.slice(0, -1)));
            } else {
              onChange('');
            }
            return;
          }
        }
      }

      onKeyDown?.(e);
    };

    return (
      <Input
        ref={ref}
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        label={label}
        placeholder={placeholder}
        value={displayValue}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        {...props}
      />
    );
  }
);

PhoneInput.displayName = 'PhoneInput';
