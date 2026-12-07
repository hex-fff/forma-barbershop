import { Calendar, Clock, Edit3, Phone, User } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useToast } from '../../context/ToastContext';
import { apiFetch, ApiError } from '../../lib/api';
import { APPOINTMENT_STATUS_DISPLAY } from '../../lib/appointmentStatus';
import {
  formatDurationMinutes,
  formatIsoDateWeekdayRussian,
  formatPhoneDisplay,
  formatPrice,
} from '../../lib/format';
import type { Appointment, AppointmentStatus } from '../../types';
import { Badge, Button, Modal, SafeImage } from '../ui';

interface AppointmentDetailModalProps {
  appointment: Appointment | null;
  onClose: () => void;
  onEdit: (appointment: Appointment) => void;
  onUpdated: (updatedAppointment?: Appointment) => void;
}

const QUICK_STATUSES: Array<{ status: AppointmentStatus; label: string }> = [
  { status: 'CONFIRMED', label: 'Подтверждена' },
  { status: 'COMPLETED', label: 'Завершён' },
  { status: 'NO_SHOW', label: 'Неявка' },
];

export function AppointmentDetailModal({
  appointment,
  onClose,
  onEdit,
  onUpdated,
}: AppointmentDetailModalProps) {
  const toast = useToast();
  const [submitting, setSubmitting] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);

  useEffect(() => {
    setConfirmCancel(false);
  }, [appointment]);

  const handleChangeStatus = async (nextStatus: AppointmentStatus) => {
    if (!appointment) return;
    setSubmitting(true);
    try {
      const res = await apiFetch<{ message: string; appointment: Appointment }>(
        `/api/admin/appointments/${appointment.id}`,
        {
          method: 'PATCH',
          body: JSON.stringify({ status: nextStatus }),
        }
      );

      if (nextStatus === 'CANCELLED') {
        toast.success('Запись отменена');
        onUpdated();
        onClose();
      } else {
        toast.success('Статус визита обновлён');
        onUpdated(res.appointment);
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) return;
      toast.error(
        err instanceof ApiError
          ? err.message
          : 'Не удалось обновить статус записи'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const statusMeta = appointment
    ? APPOINTMENT_STATUS_DISPLAY[appointment.status]
    : null;

  return (
    <Modal
      isOpen={appointment !== null}
      onClose={onClose}
      disableClose={submitting}
      title={appointment ? `Запись #${appointment.id}` : 'Детали записи'}
      subtitle={
        appointment
          ? appointment.createdBy === 'ADMIN'
            ? 'Создана администратором'
            : 'Онлайн-запись гостя'
          : undefined
      }
      maxWidthClass="max-w-lg"
    >
      {appointment && statusMeta && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-main p-4">
            <div className="space-y-1">
              <p className="flex items-center gap-2 text-sm font-semibold text-primary">
                <Calendar className="h-4 w-4 text-brand-warm" />
                <span>{formatIsoDateWeekdayRussian(appointment.date)}</span>
              </p>
              <p className="flex items-center gap-2 text-xs tabular-nums text-secondary">
                <Clock className="h-3.5 w-3.5" />
                <span>
                  {appointment.startTime} — {appointment.endTime} ·{' '}
                  {formatDurationMinutes(appointment.totalDuration)}
                </span>
              </p>
            </div>
            <Badge variant={statusMeta.variant} dot={statusMeta.dot}>
              {statusMeta.label}
            </Badge>
          </div>

          <div className="rounded-2xl border border-subtle/80 bg-surface p-4">
            <p className="text-xs font-medium text-secondary">Гость</p>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-base font-semibold text-primary">
                <User className="h-4 w-4 text-secondary" />
                {appointment.clientName}
              </span>
              <a
                href={`tel:${appointment.clientPhone}`}
                className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1 text-xs font-medium tabular-nums text-primary transition-colors hover:bg-strong/40"
              >
                <Phone className="h-3.5 w-3.5 text-brand-warm" />
                {formatPhoneDisplay(appointment.clientPhone)}
              </a>
            </div>
          </div>

          <div className="space-y-4 rounded-2xl border border-subtle/80 bg-surface p-4">
            <div className="flex items-center gap-3 border-b border-subtle/70 pb-3.5">
              <SafeImage
                src={appointment.barber.photoUrl}
                alt={appointment.barber.fullName}
                fallbackSubLabel={appointment.barber.fullName}
                portrait
                wrapperClassName="h-12 w-10 shrink-0 overflow-hidden rounded-xl border border-subtle/80 bg-muted"
                className="h-full w-full object-cover"
              />
              <div>
                <p className="text-sm font-semibold text-primary">
                  {appointment.barber.fullName}
                </p>
                <p className="text-xs text-secondary">
                  {appointment.barber.position}
                </p>
              </div>
            </div>

            <ul className="space-y-2">
              {appointment.services.map((svc) => (
                <li
                  key={svc.id}
                  className="flex items-baseline justify-between gap-3 text-sm"
                >
                  <span className="text-primary">{svc.name}</span>
                  <span className="shrink-0 font-medium tabular-nums text-primary">
                    {formatPrice(svc.priceAtBooking)}
                  </span>
                </li>
              ))}
            </ul>

            <div className="flex items-baseline justify-between border-t border-subtle/70 pt-3">
              <span className="text-xs font-medium text-secondary">Итого</span>
              <span className="text-lg font-semibold tabular-nums text-primary">
                {formatPrice(appointment.totalPrice)}
              </span>
            </div>

            {appointment.notes && (
              <div className="rounded-xl bg-main px-3.5 py-2.5 text-xs text-secondary">
                <strong className="font-semibold text-primary">Пожелания: </strong>
                {appointment.notes}
              </div>
            )}
          </div>

          {appointment.review && (
            <div className="rounded-2xl bg-main p-4 text-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-primary">
                  Отзыв гостя
                </span>
                <span className="text-xs font-semibold tabular-nums text-primary">
                  {appointment.review.rating} / 5
                </span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-secondary">
                {appointment.review.comment}
              </p>
            </div>
          )}

          <div className="space-y-2">
            <p className="text-xs font-medium text-secondary">Быстрый статус</p>
            <div className="flex flex-wrap gap-2">
              {QUICK_STATUSES.map((item) => {
                const isActive = appointment.status === item.status;
                return (
                  <Button
                    key={item.status}
                    size="sm"
                    variant={isActive ? 'primary' : 'secondary'}
                    disabled={submitting || isActive}
                    onClick={() => void handleChangeStatus(item.status)}
                  >
                    {item.label}
                  </Button>
                );
              })}
            </div>
          </div>

          {confirmCancel ? (
            <div className="animate-fade-in space-y-3 rounded-2xl border border-status-danger-text/25 bg-status-danger-bg p-4">
              <p className="text-sm font-medium text-status-danger-text">
                Отменить эту запись и освободить слот?
              </p>
              <div className="flex flex-wrap justify-end gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={submitting}
                  onClick={() => setConfirmCancel(false)}
                >
                  Назад
                </Button>
                <Button
                  size="sm"
                  variant="danger"
                  isLoading={submitting}
                  onClick={() => void handleChangeStatus('CANCELLED')}
                >
                  Да, отменить запись
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col-reverse gap-2.5 border-t border-subtle/80 pt-4 sm:flex-row sm:justify-between">
              {appointment.status !== 'CANCELLED' ? (
                <Button
                  variant="danger"
                  size="sm"
                  disabled={submitting}
                  onClick={() => setConfirmCancel(true)}
                >
                  Отменить запись
                </Button>
              ) : (
                <span />
              )}

              <Button
                variant="secondary"
                size="sm"
                disabled={submitting}
                onClick={() => {
                  const target = appointment;
                  onClose();
                  onEdit(target);
                }}
              >
                <span className="inline-flex items-center gap-1.5">
                  <Edit3 className="h-3.5 w-3.5" />
                  Редактировать
                </span>
              </Button>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}