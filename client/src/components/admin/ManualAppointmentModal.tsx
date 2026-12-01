import { Check, Clock } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useToast } from '../../context/ToastContext';
import { apiFetch, ApiError } from '../../lib/api';
import {
  formatDurationMinutes,
  formatPrice,
  getTodayIsoDateMoscow,
} from '../../lib/format';
import type {
  AdminBarber,
  AdminService,
  Appointment,
  AvailableSlot,
  AvailableSlotsResponse,
} from '../../types';
import {
  Button,
  Input,
  Modal,
  PhoneInput,
  Select,
  Spinner,
  isPhoneComplete,
} from '../ui';

export interface ManualAppointmentPrefill {
  barberId?: number;
  date?: string;
  startTime?: string;
}

interface ManualAppointmentModalProps {
  isOpen: boolean;
  editingAppointment: Appointment | null;
  prefill?: ManualAppointmentPrefill | null;
  barbers: AdminBarber[];
  services: AdminService[];
  onClose: () => void;
  onSaved: () => void;
}

function areIdSetsEqual(a: number[], b: number[]): boolean {
  if (a.length !== b.length) return false;
  const setB = new Set(b);
  return a.every((id) => setB.has(id));
}

export function ManualAppointmentModal({
  isOpen,
  editingAppointment,
  prefill,
  barbers,
  services,
  onClose,
  onSaved,
}: ManualAppointmentModalProps) {
  const toast = useToast();
  const isEditing = editingAppointment !== null;
  const todayDate = getTodayIsoDateMoscow();

  const activeServices = useMemo(
    () => services.filter((s) => s.isActive),
    [services]
  );
  const activeBarbers = useMemo(
    () => barbers.filter((b) => b.isActive),
    [barbers]
  );

  const inactiveEditingBarber = useMemo(() => {
    if (!editingAppointment) return null;
    if (activeBarbers.some((b) => b.id === editingAppointment.barberId)) {
      return null;
    }
    const found = barbers.find((b) => b.id === editingAppointment.barberId);
    if (found) {
      return {
        id: found.id,
        fullName: found.fullName,
        position: found.position,
      };
    }
    return {
      id: editingAppointment.barberId,
      fullName: editingAppointment.barber.fullName,
      position: editingAppointment.barber.position,
    };
  }, [editingAppointment, activeBarbers, barbers]);

  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [selectedServiceIds, setSelectedServiceIds] = useState<number[]>([]);
  const [barberId, setBarberId] = useState<number | ''>('');
  const [date, setDate] = useState(todayDate);
  const [startTime, setStartTime] = useState('');
  const [notes, setNotes] = useState('');

  const startTimeRef = useRef(startTime);
  startTimeRef.current = startTime;

  const [slots, setSlots] = useState<AvailableSlot[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [slotsReason, setSlotsReason] = useState<string | null>(null);

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    setFieldErrors({});
    if (editingAppointment) {
      setClientName(editingAppointment.clientName);
      setClientPhone(editingAppointment.clientPhone);
      setSelectedServiceIds(
        editingAppointment.services.map((s) => s.serviceId)
      );
      setBarberId(editingAppointment.barberId);
      setDate(editingAppointment.date);
      setStartTime(editingAppointment.startTime);
      setNotes(editingAppointment.notes || '');
      return;
    }

    setClientName('');
    setClientPhone('');
    const defaultService = activeServices[0]?.id;
    setSelectedServiceIds(defaultService ? [defaultService] : []);
    setBarberId(prefill?.barberId ?? activeBarbers[0]?.id ?? '');
    setDate(prefill?.date ?? todayDate);
    setStartTime(prefill?.startTime ?? '');
    setNotes('');
  }, [
    isOpen,
    editingAppointment,
    prefill,
    activeServices,
    activeBarbers,
    todayDate,
  ]);

  const selectedBarberObj = useMemo(
    () => barbers.find((b) => b.id === Number(barberId)) ?? null,
    [barbers, barberId]
  );

  const barberSupportsAllServices = useMemo(() => {
    if (!selectedBarberObj || selectedServiceIds.length === 0) return true;
    const set = new Set(selectedBarberObj.serviceIds);
    return selectedServiceIds.every((id) => set.has(id));
  }, [selectedBarberObj, selectedServiceIds]);

  const selectedServicesList = useMemo(() => {
    const map = new Map(services.map((s) => [s.id, s]));
    return selectedServiceIds
      .map((id) => map.get(id))
      .filter((s): s is AdminService => Boolean(s));
  }, [services, selectedServiceIds]);

  const totalPrice = selectedServicesList.reduce((sum, s) => sum + s.price, 0);
  const totalDuration = selectedServicesList.reduce(
    (sum, s) => sum + s.durationMinutes,
    0
  );

  const isEditingFixedPastSlot = Boolean(
    isEditing &&
      editingAppointment &&
      date < todayDate &&
      date === editingAppointment.date &&
      Number(barberId) === editingAppointment.barberId
  );

  // Подгрузка доступных слотов через админский /api/admin/slots (с debounce 180мс и поддержкой excludeAppointmentId)
  useEffect(() => {
    if (!isOpen || !barberId || selectedServiceIds.length === 0 || !date) {
      setSlots([]);
      setSlotsLoading(false);
      setSlotsReason(null);
      return;
    }

    if (isEditingFixedPastSlot) {
      setSlots([]);
      setSlotsLoading(false);
      setSlotsReason(
        `Прошедший визит — время начала (${editingAppointment?.startTime ?? startTimeRef.current}) зафиксировано, можно обновить контакты, услуги или заметку.`
      );
      return;
    }

    let active = true;
    setSlotsLoading(true);
    setSlotsReason(null);

    const timer = window.setTimeout(() => {
      const qs = new URLSearchParams({
        date,
        serviceIds: selectedServiceIds.join(','),
        barberId: String(barberId),
      });
      if (editingAppointment) {
        qs.set('excludeAppointmentId', String(editingAppointment.id));
      }

      apiFetch<AvailableSlotsResponse>(`/api/admin/slots?${qs.toString()}`)
        .then((res) => {
          if (!active) return;
          setSlots(res.slots);
          setSlotsReason(res.reason ?? null);

          const currentTime = startTimeRef.current;
          if (!currentTime) return;
          const existsInSlots = res.slots.some((s) => s.time === currentTime);

          if (!editingAppointment) {
            if (!existsInSlots) {
              setStartTime('');
            }
            return;
          }

          const origIds = editingAppointment.services.map((s) => s.serviceId);
          const scheduleChanged =
            Number(barberId) !== editingAppointment.barberId ||
            date !== editingAppointment.date ||
            !areIdSetsEqual(selectedServiceIds, origIds);

          if (scheduleChanged && !existsInSlots) {
            setStartTime('');
          }
        })
        .catch((err) => {
          if (!active) return;
          if (err instanceof ApiError && err.status === 401) return;
          setSlots([]);
          setSlotsReason(
            err instanceof Error ? err.message : 'Не удалось загрузить слоты'
          );
        })
        .finally(() => {
          if (active) setSlotsLoading(false);
        });
    }, 180);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [
    isOpen,
    barberId,
    selectedServiceIds,
    date,
    editingAppointment,
    isEditingFixedPastSlot,
  ]);

  const toggleService = (serviceId: number) => {
    setSelectedServiceIds((prev) =>
      prev.includes(serviceId)
        ? prev.filter((id) => id !== serviceId)
        : [...prev, serviceId]
    );
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const errors: Record<string, string> = {};

    if (clientName.trim().length < 2) {
      errors.clientName = 'Укажите имя клиента (от 2 символов)';
    }
    if (!isPhoneComplete(clientPhone)) {
      errors.clientPhone =
        'Введите полный номер телефона в формате +7 (999) 000-00-00';
    }
    if (selectedServiceIds.length === 0) {
      errors.services = 'Выберите хотя бы одну услугу';
    }
    if (!barberId) {
      errors.barberId = 'Выберите мастера';
    }
    if (!date) {
      errors.date = 'Укажите дату';
    }
    if (!startTime) {
      errors.startTime = 'Выберите свободное время';
    }

    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    try {
      if (isEditing && editingAppointment) {
        await apiFetch(`/api/admin/appointments/${editingAppointment.id}`, {
          method: 'PATCH',
          body: JSON.stringify({
            clientName: clientName.trim(),
            clientPhone,
            barberId: Number(barberId),
            serviceIds: selectedServiceIds,
            date,
            startTime,
            notes: notes.trim(),
          }),
        });
        toast.success('Запись обновлена');
      } else {
        await apiFetch('/api/admin/appointments', {
          method: 'POST',
          body: JSON.stringify({
            clientName: clientName.trim(),
            clientPhone,
            barberId: Number(barberId),
            serviceIds: selectedServiceIds,
            date,
            startTime,
            notes: notes.trim(),
          }),
        });
        toast.success('Запись создана');
      }
      onSaved();
      onClose();
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) return;
      toast.error(
        err instanceof ApiError
          ? err.message
          : 'Не удалось сохранить запись'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      disableClose={submitting}
      title={isEditing ? 'Редактирование записи' : 'Новая запись по телефону'}
      subtitle={isEditing ? `Запись #${editingAppointment?.id}` : 'Администратор'}
      maxWidthClass="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Имя гостя"
            placeholder="Антон Крылов"
            value={clientName}
            onChange={(e) => {
              setClientName(e.target.value);
              if (fieldErrors.clientName) {
                setFieldErrors((p) => ({ ...p, clientName: '' }));
              }
            }}
            error={fieldErrors.clientName}
          />

          <PhoneInput
            label="Телефон"
            value={clientPhone}
            onChange={(val) => {
              setClientPhone(val);
              if (fieldErrors.clientPhone) {
                setFieldErrors((p) => ({ ...p, clientPhone: '' }));
              }
            }}
            error={fieldErrors.clientPhone}
          />
        </div>

        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-xs font-medium text-secondary">
              Услуги ({selectedServiceIds.length})
            </label>
            {selectedServiceIds.length > 0 && (
              <span className="text-xs font-semibold tabular-nums text-primary">
                {formatDurationMinutes(totalDuration)} · {formatPrice(totalPrice)}
              </span>
            )}
          </div>

          <div
            className={`grid gap-2 rounded-2xl border border-subtle/80 bg-main p-2.5 sm:grid-cols-2 ${
              activeServices.length > 10 ? 'max-h-60 overflow-y-auto' : ''
            }`}
          >
            {activeServices.map((svc) => {
              const checked = selectedServiceIds.includes(svc.id);
              return (
                <button
                  key={svc.id}
                  type="button"
                  onClick={() => toggleService(svc.id)}
                  className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs transition-colors ${
                    checked
                      ? 'border-primary bg-surface font-semibold text-primary shadow-sm'
                      : 'border-subtle/60 bg-surface/60 text-secondary hover:border-strong hover:text-primary'
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <span
                      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                        checked
                          ? 'border-accent bg-accent text-surface'
                          : 'border-strong bg-main text-transparent'
                      }`}
                    >
                      <Check className="h-2.5 w-2.5" strokeWidth={2.5} />
                    </span>
                    <span className="truncate">{svc.name}</span>
                  </span>
                  <span className="shrink-0 tabular-nums text-secondary">
                    {formatPrice(svc.price)}
                  </span>
                </button>
              );
            })}
          </div>
          {fieldErrors.services && (
            <p className="text-xs text-status-danger-text">
              {fieldErrors.services}
            </p>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Select
            id="admin-appt-barber"
            label="Мастер"
            value={barberId}
            onChange={(e) =>
              setBarberId(e.target.value ? Number(e.target.value) : '')
            }
            error={fieldErrors.barberId}
          >
            <option value="">Выберите мастера</option>
            {activeBarbers.map((b) => (
              <option key={b.id} value={b.id}>
                {b.fullName} ({b.position})
              </option>
            ))}
            {inactiveEditingBarber && (
              <option value={inactiveEditingBarber.id}>
                {inactiveEditingBarber.fullName} (скрыт)
              </option>
            )}
          </Select>

          <div className="space-y-1.5">
            <label
              htmlFor="admin-appt-date"
              className="block text-xs font-medium text-secondary"
            >
              Дата визита
            </label>
            <input
              id="admin-appt-date"
              type="date"
              min={
                editingAppointment && editingAppointment.date < todayDate
                  ? undefined
                  : todayDate
              }
              value={date}
              onChange={(e) => {
                setDate(e.target.value);
                setStartTime('');
              }}
              className="h-12 w-full rounded-xl border border-subtle bg-surface px-3.5 text-sm tabular-nums text-primary focus:border-strong focus:outline-none focus:ring-2 focus:ring-primary/10"
            />
            {fieldErrors.date && (
              <p className="text-xs text-status-danger-text">
                {fieldErrors.date}
              </p>
            )}
          </div>
        </div>

        {!barberSupportsAllServices && (
          <div className="rounded-xl border border-status-warning-text/20 bg-status-warning-bg px-3.5 py-2.5 text-xs text-status-warning-text">
            Выбранный мастер не выполняет одну из отмеченных услуг.
          </div>
        )}

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-medium text-secondary">
              Свободное время
            </label>
            {startTime && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold tabular-nums text-primary">
                <Clock className="h-3.5 w-3.5 text-brand-warm" />
                Выбрано: {startTime}
              </span>
            )}
          </div>

          {slotsLoading ? (
            <div className="flex items-center justify-center gap-2 rounded-2xl border border-subtle/80 bg-main py-6 text-xs text-secondary">
              <Spinner size="sm" className="text-primary" />
              <span>Проверяем свободные окна...</span>
            </div>
          ) : slots.length === 0 ? (
            <div className="rounded-2xl border border-subtle/80 bg-main px-4 py-4 text-xs text-secondary">
              {slotsReason || 'На выбранную дату нет подходящих свободных слотов.'}
            </div>
          ) : (
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
              {slots.map((slot) => {
                const isSelected = startTime === slot.time;
                return (
                  <button
                    key={slot.time}
                    type="button"
                    onClick={() => {
                      setStartTime(slot.time);
                      if (fieldErrors.startTime) {
                        setFieldErrors((p) => ({ ...p, startTime: '' }));
                      }
                    }}
                    className={`h-9 rounded-xl border text-xs font-semibold tabular-nums transition-all ${
                      isSelected
                        ? 'border-accent bg-accent text-surface shadow-sm'
                        : 'border-subtle/80 bg-surface text-primary hover:border-strong hover:bg-muted/60'
                    }`}
                  >
                    {slot.time}
                  </button>
                );
              })}
            </div>
          )}
          {fieldErrors.startTime && (
            <p className="text-xs text-status-danger-text">
              {fieldErrors.startTime}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="admin-appt-notes"
            className="block text-xs font-medium text-secondary"
          >
            Заметка (необязательно)
          </label>
          <textarea
            id="admin-appt-notes"
            rows={2}
            maxLength={500}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Комментарий администратора или пожелания гостя..."
            className="w-full rounded-xl border border-subtle bg-surface px-3.5 py-2.5 text-sm text-primary placeholder:text-secondary/55 focus:border-strong focus:outline-none focus:ring-2 focus:ring-primary/10"
          />
        </div>

        <div className="flex flex-col-reverse gap-2.5 border-t border-subtle/80 pt-4 sm:flex-row sm:justify-end">
          <Button
            variant="secondary"
            disabled={submitting}
            onClick={onClose}
          >
            Отмена
          </Button>
          <Button type="submit" isLoading={submitting}>
            {isEditing ? 'Сохранить изменения' : 'Создать запись'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
