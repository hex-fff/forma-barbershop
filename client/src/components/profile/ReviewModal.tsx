import { Star } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useToast } from '../../context/ToastContext';
import { apiFetch, ApiError } from '../../lib/api';
import { formatIsoDateRussian } from '../../lib/format';
import type { Appointment } from '../../types';
import { Button, Modal, SafeImage } from '../ui';

interface ReviewModalProps {
  appointment: Appointment | null;
  onClose: () => void;
  onSubmitted: () => void;
}

const RATING_LABELS: Record<number, string> = {
  1: 'Есть замечания',
  2: 'Неплохо',
  3: 'Хорошо',
  4: 'Отлично',
  5: 'Идеально',
};

export function ReviewModal({
  appointment,
  onClose,
  onSubmitted,
}: ReviewModalProps) {
  const toast = useToast();
  const [rating, setRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [comment, setComment] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (appointment) {
      setRating(5);
      setHoverRating(null);
      setComment('');
      setError(null);
    }
  }, [appointment]);

  const displayedRating = hoverRating ?? rating;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!appointment) return;

    const trimmed = comment.trim();
    if (trimmed.length < 3) {
      setError('Напишите короткий отзыв (от 3 символов)');
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      await apiFetch('/api/reviews', {
        method: 'POST',
        body: JSON.stringify({
          appointmentId: appointment.id,
          rating,
          comment: trimmed,
        }),
      });
      toast.success('Спасибо за ваш отзыв!');
      onSubmitted();
      onClose();
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) return;
      const message =
        err instanceof ApiError
          ? err.message
          : 'Не удалось отправить отзыв. Попробуйте снова';
      setError(message);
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
      title="Оценка визита"
      subtitle="Ваш отзыв о мастере"
      maxWidthClass="max-w-lg"
    >
      {appointment && (
        <form onSubmit={handleSubmit} className="space-y-5" noValidate>
          <div className="flex items-center gap-4 rounded-2xl border border-subtle/80 bg-main p-3.5">
            <SafeImage
              src={appointment.barber.photoUrl}
              alt={appointment.barber.fullName}
              fallbackSubLabel={appointment.barber.fullName}
              portrait
              wrapperClassName="h-14 w-11 shrink-0 overflow-hidden rounded-xl border border-subtle/80 bg-muted"
              className="h-full w-full object-cover"
            />
            <div className="min-w-0">
              <p className="font-semibold text-primary">
                {appointment.barber.fullName}
              </p>
              <p className="mt-0.5 text-xs tabular-nums text-secondary">
                {formatIsoDateRussian(appointment.date)} · {appointment.startTime}
              </p>
              <p className="mt-0.5 truncate text-xs text-secondary">
                {appointment.services.map((s) => s.name).join(', ')}
              </p>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-secondary">
              Ваша оценка
            </label>
            <div className="mt-2.5 space-y-1.5">
              <div
                className="inline-flex items-center gap-1"
                onMouseLeave={() => setHoverRating(null)}
              >
                {[1, 2, 3, 4, 5].map((starValue) => {
                  const isActive = starValue <= displayedRating;
                  const isExact = starValue === rating;
                  return (
                    <button
                      key={starValue}
                      type="button"
                      onMouseEnter={() => setHoverRating(starValue)}
                      onClick={() => setRating(starValue)}
                      aria-label={`${starValue} из 5 — ${RATING_LABELS[starValue]}`}
                      className={`rounded-xl p-1.5 transition-transform duration-200 ease-spring-soft hover:scale-110 active:scale-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 ${
                        isExact ? 'scale-[1.04]' : ''
                      }`}
                    >
                      <Star
                        className={`h-6 w-6 transition-colors duration-200 ${
                          isActive
                            ? 'fill-brand-warm text-brand-warm'
                            : 'text-subtle'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>

              <p className="text-xs font-medium text-primary">
                <span className="tabular-nums">{displayedRating} / 5</span>
                <span className="mx-1.5 text-subtle" aria-hidden="true">
                  ·
                </span>
                <span className="text-secondary">
                  {RATING_LABELS[displayedRating]}
                </span>
              </p>
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label
                htmlFor="review-comment"
                className="block text-xs font-medium text-secondary"
              >
                Комментарий
              </label>
              <span className="text-xs tabular-nums text-secondary">
                {comment.trim().length} / 1000
              </span>
            </div>

            <textarea
              id="review-comment"
              rows={4}
              maxLength={1000}
              value={comment}
              onChange={(e) => {
                setComment(e.target.value);
                if (error) setError(null);
              }}
              placeholder="Поделитесь впечатлениями о стрижке, работе мастера и атмосфере..."
              className={`w-full rounded-xl border bg-surface px-4 py-3 text-sm text-primary placeholder:text-secondary/55 transition-all duration-200 focus:outline-none ${
                error
                  ? 'border-status-danger-text focus:border-status-danger-text focus:ring-2 focus:ring-status-danger-text/15'
                  : 'border-subtle focus:border-strong focus:ring-2 focus:ring-primary/10'
              }`}
            />

            {error && (
              <p className="mt-1.5 text-xs text-status-danger-text">{error}</p>
            )}
          </div>

          <div className="flex flex-col-reverse gap-2.5 border-t border-subtle/80 pt-4 sm:flex-row sm:justify-end">
            <Button
              variant="secondary"
              onClick={onClose}
              disabled={submitting}
            >
              Отмена
            </Button>
            <Button type="submit" isLoading={submitting}>
              Отправить отзыв
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
