import { Check } from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useToast } from '../../context/ToastContext';
import { apiFetch, ApiError } from '../../lib/api';
import type { AdminBarber, AdminService } from '../../types';
import { Button, Input, Modal, Select } from '../ui';

interface ServiceFormModalProps {
  isOpen: boolean;
  editingService: AdminService | null;
  existingCategories: string[];
  barbers: AdminBarber[];
  onClose: () => void;
  onSaved: () => void;
}

const DURATION_OPTIONS = [15, 30, 45, 60, 75, 90, 120];

export function ServiceFormModal({
  isOpen,
  editingService,
  existingCategories,
  barbers,
  onClose,
  onSaved,
}: ServiceFormModalProps) {
  const toast = useToast();
  const isEditing = editingService !== null;
  const activeBarbers = useMemo(
    () => barbers.filter((b) => b.isActive),
    [barbers]
  );

  const [category, setCategory] = useState('Стрижки');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('1500');
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [isActive, setIsActive] = useState(true);
  const [selectedBarberIds, setSelectedBarberIds] = useState<number[]>([]);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setFieldErrors({});
    if (editingService) {
      setCategory(editingService.category);
      setName(editingService.name);
      setDescription(editingService.description);
      setPrice(String(editingService.price));
      setDurationMinutes(editingService.durationMinutes);
      setIsActive(editingService.isActive);
      setSelectedBarberIds(editingService.barberIds ?? []);
      return;
    }

    setCategory(existingCategories[0] || 'Стрижки');
    setName('');
    setDescription('');
    setPrice('1500');
    setDurationMinutes(60);
    setIsActive(true);
    setSelectedBarberIds(activeBarbers.map((b) => b.id));
  }, [isOpen, editingService, existingCategories, activeBarbers]);

  const toggleBarber = (barberId: number) => {
    setSelectedBarberIds((prev) =>
      prev.includes(barberId)
        ? prev.filter((id) => id !== barberId)
        : [...prev, barberId]
    );
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const errors: Record<string, string> = {};

    if (category.trim().length < 2) {
      errors.category = 'Укажите категорию (от 2 символов)';
    }
    if (name.trim().length < 2) {
      errors.name = 'Укажите название услуги (от 2 символов)';
    }
    const numericPrice = Number(price);
    if (!Number.isInteger(numericPrice) || numericPrice < 0 || numericPrice > 100000) {
      errors.price = 'Укажите целую цену от 0 до 100 000 ₽';
    }

    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    try {
      if (isEditing && editingService) {
        await apiFetch(`/api/admin/services/${editingService.id}`, {
          method: 'PATCH',
          body: JSON.stringify({
            category: category.trim(),
            name: name.trim(),
            description: description.trim(),
            price: numericPrice,
            durationMinutes,
            isActive,
            barberIds: selectedBarberIds,
          }),
        });
        toast.success('Услуга обновлена');
      } else {
        await apiFetch('/api/admin/services', {
          method: 'POST',
          body: JSON.stringify({
            category: category.trim(),
            name: name.trim(),
            description: description.trim(),
            price: numericPrice,
            durationMinutes,
            isActive,
            barberIds: selectedBarberIds,
          }),
        });
        toast.success('Услуга добавлена');
      }
      onSaved();
      onClose();
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) return;
      toast.error(
        err instanceof ApiError ? err.message : 'Не удалось сохранить услугу'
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
      title={isEditing ? 'Редактирование услуги' : 'Новая услуга'}
      subtitle="Прайс-лист студии"
      maxWidthClass="max-w-lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div className="space-y-2">
          <Input
            label="Категория"
            placeholder="Например, Стрижки"
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              if (fieldErrors.category) {
                setFieldErrors((p) => ({ ...p, category: '' }));
              }
            }}
            error={fieldErrors.category}
          />
          {existingCategories.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {existingCategories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    category.trim() === cat
                      ? 'border-accent bg-accent text-surface'
                      : 'border-subtle bg-main text-secondary hover:text-primary'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          )}
        </div>

        <Input
          label="Название услуги"
          placeholder="Мужская стрижка"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            if (fieldErrors.name) {
              setFieldErrors((p) => ({ ...p, name: '' }));
            }
          }}
          error={fieldErrors.name}
        />

        <div className="space-y-1.5">
          <label
            htmlFor="service-description"
            className="block text-xs font-medium text-secondary"
          >
            Описание
          </label>
          <textarea
            id="service-description"
            rows={2}
            maxLength={500}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Кратко опишите, что входит в процедуру..."
            className="w-full rounded-xl border border-subtle bg-surface px-3.5 py-2.5 text-sm text-primary placeholder:text-secondary/55 focus:border-strong focus:outline-none focus:ring-2 focus:ring-primary/10"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Стоимость (₽)"
            type="number"
            min={0}
            max={100000}
            step={50}
            value={price}
            onChange={(e) => {
              setPrice(e.target.value);
              if (fieldErrors.price) {
                setFieldErrors((p) => ({ ...p, price: '' }));
              }
            }}
            error={fieldErrors.price}
          />

          <Select
            id="service-duration"
            label="Длительность"
            value={durationMinutes}
            onChange={(e) => setDurationMinutes(Number(e.target.value))}
            className="tabular-nums"
          >
            {DURATION_OPTIONS.map((mins) => (
              <option key={mins} value={mins}>
                {mins} мин
              </option>
            ))}
          </Select>
        </div>

        <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-subtle/80 bg-main/60 px-3.5 py-3 text-sm text-primary">
          <input
            type="checkbox"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
            className="h-4 w-4 rounded accent-accent"
          />
          <span>Отображать на сайте и в онлайн-записи</span>
        </label>

        {activeBarbers.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-medium text-secondary">
              Мастера, выполняющие услугу
            </p>
            <div className="flex flex-wrap gap-2">
              {activeBarbers.map((barber) => {
                const selected = selectedBarberIds.includes(barber.id);
                return (
                  <button
                    key={barber.id}
                    type="button"
                    onClick={() => toggleBarber(barber.id)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                      selected
                        ? 'border-accent bg-accent text-surface'
                        : 'border-subtle bg-surface text-secondary hover:text-primary'
                    }`}
                  >
                    {selected && <Check className="h-3 w-3" />}
                    {barber.fullName}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="flex flex-col-reverse gap-2.5 border-t border-subtle/80 pt-4 sm:flex-row sm:justify-end">
          <Button
            variant="secondary"
            disabled={submitting}
            onClick={onClose}
          >
            Отмена
          </Button>
          <Button type="submit" isLoading={submitting}>
            {isEditing ? 'Сохранить изменения' : 'Добавить услугу'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
