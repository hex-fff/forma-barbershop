import type { BadgeVariant } from '../components/ui';
import type { AppointmentStatus } from '../types';

export const APPOINTMENT_STATUS_DISPLAY: Record<
  AppointmentStatus,
  { label: string; barberLabel: string; variant: BadgeVariant; dot?: boolean }
> = {
  CONFIRMED: {
    label: 'Подтверждена',
    barberLabel: 'Ожидается',
    variant: 'info',
    dot: true,
  },
  COMPLETED: {
    label: 'Завершён',
    barberLabel: 'Завершён',
    variant: 'success',
  },
  CANCELLED: {
    label: 'Отменена',
    barberLabel: 'Отменена',
    variant: 'danger',
  },
  NO_SHOW: {
    label: 'Неявка',
    barberLabel: 'Не пришёл',
    variant: 'danger',
  },
};
