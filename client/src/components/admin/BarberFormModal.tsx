import { Check } from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useToast } from '../../context/ToastContext';
import { apiFetch, ApiError } from '../../lib/api';
import type { AdminBarber, AdminService } from '../../types';
import {
  Button,
  Input,
  Modal,
  PhoneInput,
  SafeImage,
  isPhoneComplete,
} from '../ui';

interface BarberFormModalProps {
  isOpen: boolean;
  editingBarber: AdminBarber | null;
  services: AdminService[];
  onClose: () => void;
  onSaved: () => void;
}

const PHOTO_PRESETS = [
  {
    label: 'Портрет 1',
    url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=800&q=80',
  },
  {
    label: 'Портрет 2',
    url: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=800&q=80',
  },
  {
    label: 'Портрет 3',
    url: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=800&q=80',
  },
  {
    label: 'Портрет 4',
    url: 'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?auto=format&fit=crop&w=800&q=80',
  },
];

export function BarberFormModal({
  isOpen,
  editingBarber,
  services,
  onClose,
  onSaved,
}: BarberFormModalProps) {
  const toast = useToast();
  const isEditing = editingBarber !== null;
  const activeServices = useMemo(
    () => services.filter((s) => s.isActive),
    [services]
  );

  const [fullName, setFullName] = useState('');
  const [position, setPosition] = useState('Барбер');
  const [bio, setBio] = useState('');
  const [photoUrl, setPhotoUrl] = useState(PHOTO_PRESETS[3].url);
  const [selectedServiceIds, setSelectedServiceIds] = useState<number[]>([]);

  const [createAccount, setCreateAccount] = useState(false);
  const [accountPhone, setAccountPhone] = useState('');
  const [accountPassword, setAccountPassword] = useState('');

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setFieldErrors({});
    setCreateAccount(false);
    setAccountPhone('');
    setAccountPassword('');

    if (editingBarber) {
      setFullName(editingBarber.fullName);
      setPosition(editingBarber.position);
      setBio(editingBarber.bio);
      setPhotoUrl(editingBarber.photoUrl);
      setSelectedServiceIds(editingBarber.serviceIds);
      return;
    }

    setFullName('');
    setPosition('Барбер');
    setBio('');
    setPhotoUrl(PHOTO_PRESETS[3].url);
    setSelectedServiceIds(activeServices.map((s) => s.id));
  }, [isOpen, editingBarber, activeServices]);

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

    if (fullName.trim().length < 2) {
      errors.fullName = 'Укажите имя и фамилию (от 2 символов)';
    }
    if (position.trim().length < 2) {
      errors.position = 'Укажите должность';
    }
    if (photoUrl.trim() !== '' && !/^https?:\/\/.+/.test(photoUrl.trim())) {
      errors.photoUrl = 'Укажите корректную ссылку http:// или https://';
    }
    if (!isEditing && createAccount) {
      if (!isPhoneComplete(accountPhone)) {
        errors.accountPhone = 'Введите полный номер телефона';
      }
      if (accountPassword.length < 6) {
        errors.accountPassword = 'Пароль не менее 6 символов';
      }
    }

    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    try {
      if (isEditing && editingBarber) {
        await apiFetch(`/api/admin/barbers/${editingBarber.id}`, {
          method: 'PATCH',
          body: JSON.stringify({
            fullName: fullName.trim(),
            position: position.trim(),
            bio: bio.trim(),
            photoUrl: photoUrl.trim(),
            serviceIds: selectedServiceIds,
          }),
        });
        toast.success('Профиль мастера обновлён');
      } else {
        await apiFetch('/api/admin/barbers', {
          method: 'POST',
          body: JSON.stringify({
            fullName: fullName.trim(),
            position: position.trim(),
            bio: bio.trim(),
            photoUrl: photoUrl.trim(),
            serviceIds: selectedServiceIds,
            ...(createAccount
              ? {
                  account: {
                    phone: accountPhone,
                    password: accountPassword,
                  },
                }
              : {}),
          }),
        });
        toast.success('Мастер добавлен в команду');
      }
      onSaved();
      onClose();
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) return;
      toast.error(
        err instanceof ApiError ? err.message : 'Не удалось сохранить профиль'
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
      title={isEditing ? 'Редактирование мастера' : 'Новый мастер'}
      subtitle="Команда FORMA"
      maxWidthClass="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        <div className="flex flex-col gap-5 sm:flex-row">
          <div className="flex flex-col items-center gap-2">
            <SafeImage
              src={photoUrl.trim()}
              alt={fullName || 'Превью портрета'}
              fallbackSubLabel="Портрет"
              portrait
              wrapperClassName="aspect-[3/4] w-28 shrink-0 overflow-hidden rounded-2xl border border-subtle/80 bg-muted"
              className="h-full w-full object-cover"
            />
            <span className="text-[11px] text-secondary">Превью фото</span>
          </div>

          <div className="flex-1 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Имя и фамилия"
                placeholder="Илья Орлов"
                value={fullName}
                onChange={(e) => {
                  setFullName(e.target.value);
                  if (fieldErrors.fullName) {
                    setFieldErrors((p) => ({ ...p, fullName: '' }));
                  }
                }}
                error={fieldErrors.fullName}
              />

              <Input
                label="Должность"
                placeholder="Барбер / Топ-барбер"
                value={position}
                onChange={(e) => {
                  setPosition(e.target.value);
                  if (fieldErrors.position) {
                    setFieldErrors((p) => ({ ...p, position: '' }));
                  }
                }}
                error={fieldErrors.position}
              />
            </div>

            <div className="space-y-2">
              <Input
                label="Ссылка на фотографию"
                placeholder="https://..."
                value={photoUrl}
                onChange={(e) => {
                  setPhotoUrl(e.target.value);
                  if (fieldErrors.photoUrl) {
                    setFieldErrors((p) => ({ ...p, photoUrl: '' }));
                  }
                }}
                error={fieldErrors.photoUrl}
              />
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] text-secondary">Быстрые пресеты:</span>
                {PHOTO_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => setPhotoUrl(preset.url)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-1 text-[11px] font-medium transition-colors ${
                      photoUrl === preset.url
                        ? 'border-accent bg-accent text-surface'
                        : 'border-subtle bg-main text-secondary hover:text-primary'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="barber-bio"
            className="block text-xs font-medium text-secondary"
          >
            Специализация и опыт
          </label>
          <textarea
            id="barber-bio"
            rows={2}
            maxLength={600}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Опишите сильные стороны и опыт мастера..."
            className="w-full rounded-xl border border-subtle bg-surface px-3.5 py-2.5 text-sm text-primary placeholder:text-secondary/55 focus:border-strong focus:outline-none focus:ring-2 focus:ring-primary/10"
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label className="text-xs font-medium text-secondary">
              Выполняемые услуги ({selectedServiceIds.length})
            </label>
            <button
              type="button"
              onClick={() =>
                setSelectedServiceIds(activeServices.map((s) => s.id))
              }
              className="text-xs font-semibold text-brand-warm hover:underline"
            >
              Выбрать все
            </button>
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
                  className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs transition-colors ${
                    checked
                      ? 'border-primary bg-surface font-semibold text-primary shadow-sm'
                      : 'border-subtle/60 bg-surface/60 text-secondary hover:text-primary'
                  }`}
                >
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
                </button>
              );
            })}
          </div>
        </div>

        {!isEditing && (
          <div className="space-y-3 rounded-2xl border border-subtle/80 bg-main/60 p-4">
            <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-primary">
              <input
                type="checkbox"
                checked={createAccount}
                onChange={(e) => setCreateAccount(e.target.checked)}
                className="h-4 w-4 rounded accent-accent"
              />
              <span>Создать доступ в кабинет мастера (/barber)</span>
            </label>

            {createAccount && (
              <div className="animate-fade-in grid gap-3 pt-1 sm:grid-cols-2">
                <PhoneInput
                  label="Телефон для входа"
                  value={accountPhone}
                  onChange={setAccountPhone}
                  error={fieldErrors.accountPhone}
                />
                <Input
                  label="Пароль"
                  type="password"
                  placeholder="Не менее 6 символов"
                  value={accountPassword}
                  onChange={(e) => setAccountPassword(e.target.value)}
                  error={fieldErrors.accountPassword}
                />
              </div>
            )}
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
            {isEditing ? 'Сохранить изменения' : 'Добавить мастера'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
