import { useState } from 'react';
import { useToast } from '../../context/ToastContext';
import { apiFetch, ApiError } from '../../lib/api';
import { formatIsoDateRussian, formatPrice } from '../../lib/format';
import type { Appointment } from '../../types';
import { Button, Modal } from '../ui';

interface CancelAppointmentModalProps {
  appointment: Appointment | null;
  onClose: () => void;
  onCancelled: () => void;
}

export function CancelAppointmentModal({
  appointment,
  onClose,
  onCancelled,
}: CancelAppointmentModalProps) {
  const toast = useToast();
  const [submitting, setSubmitting] = useState(false);

  const handleCancel = async () => {
    if (!appointment) return;
    setSubmitting(true);
    try {
      await apiFetch(`/api/appointments/${appointment.id}/cancel`, {
        method: 'PATCH',
      });
      toast.success('Запись отменена');
      onCancelled();
      onClose();
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) return;
      const message =
        err instanceof ApiError
          ? err.message
          : 'Не удалось отменить запись. Попробуйте снова';
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={appointment !== null}
      onClose={onClose}
      disableClose={submitting}
      title="Отмена записи"
      subtitle="Подтверждение действия"
      maxWidthClass="max-w-md"
    >
      {appointment && (
        <div className="space-y-5">
          <div className="space-y-2 rounded-2xl border border-subtle/80 bg-main p-4 text-sm">
            <p className="font-medium tabular-nums text-secondary">
              {formatIsoDateRussian(appointment.date)} · {appointment.startTime} —{' '}
              {appointment.endTime}
            </p>
            <p className="font-semibold text-primary">
              Мастер: {appointment.barber.fullName}
            </p>
            <p className="text-secondary">
              {appointment.services.map((s) => s.name).join(', ')} ·{' '}
              <span className="font-semibold tabular-nums text-primary">
                {formatPrice(appointment.totalPrice)}
              </span>
            </p>
          </div>

          <p className="text-sm leading-relaxed text-secondary">
            Вы уверены, что хотите отменить визит? Освободившееся время сразу
            станет доступно другим гостям.
          </p>

          <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
            <Button
              variant="secondary"
              onClick={onClose}
              disabled={submitting}
            >
              Оставить запись
            </Button>
            <Button
              variant="danger"
              isLoading={submitting}
              onClick={() => void handleCancel()}
            >
              Да, отменить
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
