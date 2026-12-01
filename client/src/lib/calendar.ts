import type { Appointment } from '../types';
import { formatPrice } from './format';

const SALON_ADDRESS = 'Москва, Малая Бронная, 18';

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

function toIcsLocalDateTime(isoDate: string, hhmm: string): string {
  const datePart = isoDate.replace(/-/g, '');
  const timePart = hhmm.replace(/:/g, '');
  return `${datePart}T${timePart}00`;
}

function formatUtcStamp(date = new Date()): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  const hh = String(date.getUTCHours()).padStart(2, '0');
  const mm = String(date.getUTCMinutes()).padStart(2, '0');
  const ss = String(date.getUTCSeconds()).padStart(2, '0');
  return `${y}${m}${d}T${hh}${mm}${ss}Z`;
}

export function buildAppointmentIcs(appointment: Appointment): string {
  const serviceNames = appointment.services.map((s) => s.name).join(', ');
  const summary = serviceNames
    ? `FORMA — ${serviceNames} (${appointment.barber.fullName})`
    : `FORMA — Визит (${appointment.barber.fullName})`;

  const descriptionLines = [
    `Мастер: ${appointment.barber.fullName} (${appointment.barber.position})`,
    serviceNames ? `Услуги: ${serviceNames}` : '',
    `Длительность: ${appointment.totalDuration} мин`,
    `Стоимость: ${formatPrice(appointment.totalPrice)}`,
    appointment.notes ? `Пожелания: ${appointment.notes}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const dtStart = toIcsLocalDateTime(appointment.date, appointment.startTime);
  const dtEnd = toIcsLocalDateTime(appointment.date, appointment.endTime);
  const dtStamp = formatUtcStamp();

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//FORMA Barbershop//Booking//RU',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VTIMEZONE',
    'TZID:Europe/Moscow',
    'X-LIC-LOCATION:Europe/Moscow',
    'BEGIN:STANDARD',
    'TZOFFSETFROM:+0300',
    'TZOFFSETTO:+0300',
    'TZNAME:MSK',
    'DTSTART:19700101T000000',
    'END:STANDARD',
    'END:VTIMEZONE',
    'BEGIN:VEVENT',
    `UID:forma-appointment-${appointment.id}@forma-barbershop.ru`,
    `DTSTAMP:${dtStamp}`,
    `DTSTART;TZID=Europe/Moscow:${dtStart}`,
    `DTEND;TZID=Europe/Moscow:${dtEnd}`,
    `SUMMARY:${escapeIcsText(summary)}`,
    `LOCATION:${escapeIcsText(SALON_ADDRESS)}`,
    `DESCRIPTION:${escapeIcsText(descriptionLines)}`,
    'STATUS:CONFIRMED',
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    'DESCRIPTION:Напоминание о визите в FORMA через 1 час',
    'TRIGGER:-PT60M',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ];

  return `${lines.join('\r\n')}\r\n`;
}

export function downloadAppointmentIcs(appointment: Appointment): void {
  const icsContent = buildAppointmentIcs(appointment);
  const blob = new Blob([icsContent], {
    type: 'text/calendar;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'forma-visit.ics';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
