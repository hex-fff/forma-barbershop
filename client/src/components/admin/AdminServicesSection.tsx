import { Edit3, Eye, EyeOff, Plus, Search, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useToast } from '../../context/ToastContext';
import { apiFetch, ApiError } from '../../lib/api';
import { formatDurationMinutes, formatPrice } from '../../lib/format';
import type {
  AdminBarber,
  AdminBarbersResponse,
  AdminService,
  AdminServicesResponse,
} from '../../types';
import {
  Badge,
  Button,
  Card,
  Input,
  Modal,
  SegmentedControl,
  Spinner,
} from '../ui';
import { ServiceFormModal } from './ServiceFormModal';

export function AdminServicesSection() {
  const toast = useToast();

  const [services, setServices] = useState<AdminService[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [barbers, setBarbers] = useState<AdminBarber[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [categoryFilter, setCategoryFilter] = useState<string>('Все');
  const [searchQuery, setSearchQuery] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editingService, setEditingService] = useState<AdminService | null>(null);
  const [deletingService, setDeletingService] = useState<AdminService | null>(
    null
  );
  const [deleteSubmitting, setDeleteSubmitting] = useState(false);
  const [togglingId, setTogglingId] = useState<number | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [servicesRes, barbersRes] = await Promise.all([
        apiFetch<AdminServicesResponse>('/api/admin/services'),
        apiFetch<AdminBarbersResponse>('/api/admin/barbers'),
      ]);
      setServices(servicesRes.services);
      setCategories(servicesRes.categories);
      setBarbers(barbersRes.barbers);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Не удалось загрузить прайс-лист'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const categoryOptions = useMemo(
    () => [
      { value: 'Все', label: 'Все' },
      ...categories.map((c) => ({ value: c, label: c })),
    ],
    [categories]
  );

  const filteredServices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return services.filter((svc) => {
      if (categoryFilter !== 'Все' && svc.category !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      return (
        svc.name.toLowerCase().includes(q) ||
        svc.description.toLowerCase().includes(q) ||
        svc.category.toLowerCase().includes(q)
      );
    });
  }, [services, categoryFilter, searchQuery]);

  const handleToggleVisibility = async (service: AdminService) => {
    setTogglingId(service.id);
    try {
      await apiFetch(`/api/admin/services/${service.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !service.isActive }),
      });
      toast.success(
        service.isActive ? 'Услуга скрыта из меню' : 'Услуга снова активна'
      );
      void loadData();
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) return;
      toast.error(
        err instanceof ApiError ? err.message : 'Не удалось изменить статус'
      );
    } finally {
      setTogglingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingService) return;
    setDeleteSubmitting(true);
    try {
      const res = await apiFetch<{
        deleted: boolean;
        archived: boolean;
        message: string;
      }>(`/api/admin/services/${deletingService.id}`, {
        method: 'DELETE',
      });
      toast.success(res.message);
      setDeletingService(null);
      void loadData();
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) return;
      toast.error(
        err instanceof ApiError ? err.message : 'Не удалось удалить услугу'
      );
    } finally {
      setDeleteSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-medium text-brand-warm">Прайс-лист</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-[-0.025em] text-primary sm:text-3xl">
            Услуги и цены
          </h1>
          <p className="mt-1 text-sm text-secondary">
            Изменения сразу отражаются на публичной витрине и в онлайн-записи.
          </p>
        </div>

        <Button
          onClick={() => {
            setEditingService(null);
            setFormOpen(true);
          }}
        >
          <span className="inline-flex items-center gap-1.5">
            <Plus className="h-4 w-4" />
            Добавить услугу
          </span>
        </Button>
      </div>

      <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
        {categoryOptions.length > 1 && (
          <SegmentedControl
            value={categoryFilter}
            onChange={setCategoryFilter}
            options={categoryOptions}
            ariaLabel="Категории услуг"
          />
        )}

        <div className="relative w-full lg:w-72">
          <Input
            placeholder="Поиск по названию..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            rightElement={<Search className="h-4 w-4 text-secondary" />}
          />
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center gap-3 rounded-2xl border border-subtle/80 bg-surface py-16 text-sm text-secondary">
          <Spinner size="md" className="text-primary" />
          <span>Загружаем услуги...</span>
        </div>
      ) : error ? (
        <Card padding="lg" className="text-center">
          <p className="text-sm text-status-danger-text">{error}</p>
          <div className="mt-4">
            <Button variant="secondary" size="sm" onClick={() => void loadData()}>
              Повторить
            </Button>
          </div>
        </Card>
      ) : filteredServices.length === 0 ? (
        <Card padding="lg" className="text-center text-sm text-secondary">
          По вашему запросу услуг не найдено.
        </Card>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-subtle/80 bg-surface shadow-[0_2px_24px_rgba(29,29,31,0.04)]">
          <div className="divide-y divide-subtle/70">
            {filteredServices.map((service) => (
              <div
                key={service.id}
                className={`flex flex-col justify-between gap-4 px-5 py-4 transition-colors hover:bg-main/60 sm:px-6 lg:flex-row lg:items-center ${
                  !service.isActive ? 'opacity-65' : ''
                }`}
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-semibold text-primary">
                      {service.name}
                    </h2>
                    <span className="rounded-full bg-muted px-2.5 py-0.5 text-[11px] font-medium text-secondary">
                      {service.category}
                    </span>
                    <Badge
                      variant={service.isActive ? 'success' : 'default'}
                      dot={service.isActive}
                    >
                      {service.isActive ? 'Активна' : 'Скрыта'}
                    </Badge>
                  </div>
                  {service.description && (
                    <p className="max-w-2xl text-sm text-secondary">
                      {service.description}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 lg:justify-end">
                  <div className="flex items-center gap-5 tabular-nums">
                    <span className="text-xs font-medium text-secondary sm:text-sm">
                      {formatDurationMinutes(service.durationMinutes)}
                    </span>
                    <span className="min-w-[82px] text-right text-base font-semibold text-primary">
                      {formatPrice(service.price)}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        setEditingService(service);
                        setFormOpen(true);
                      }}
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <Edit3 className="h-3.5 w-3.5" />
                        Редактировать
                      </span>
                    </Button>

                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={togglingId === service.id}
                      onClick={() => void handleToggleVisibility(service)}
                      title={
                        service.isActive
                          ? 'Скрыть услугу'
                          : 'Вернуть в активный список'
                      }
                    >
                      <span className="inline-flex items-center gap-1.5">
                        {service.isActive ? (
                          <>
                            <EyeOff className="h-3.5 w-3.5" />
                            Скрыть
                          </>
                        ) : (
                          <>
                            <Eye className="h-3.5 w-3.5" />
                            Показать
                          </>
                        )}
                      </span>
                    </Button>

                    <button
                      type="button"
                      onClick={() => setDeletingService(service)}
                      aria-label={`Удалить услугу ${service.name}`}
                      title="Удалить услугу"
                      className="inline-flex h-9 w-9 items-center justify-center rounded-full text-secondary transition-colors hover:bg-status-danger-bg hover:text-status-danger-text"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <ServiceFormModal
        isOpen={formOpen}
        editingService={editingService}
        existingCategories={categories}
        barbers={barbers}
        onClose={() => {
          setFormOpen(false);
          setEditingService(null);
        }}
        onSaved={() => void loadData()}
      />

      <Modal
        isOpen={deletingService !== null}
        onClose={() => setDeletingService(null)}
        disableClose={deleteSubmitting}
        title="Удаление услуги"
        subtitle="Подтверждение"
        maxWidthClass="max-w-md"
      >
        {deletingService && (
          <div className="space-y-4">
            <p className="text-sm leading-relaxed text-secondary">
              {deletingService.appointmentsCount > 0 ? (
                <>
                  По услуге{' '}
                  <strong className="text-primary">{deletingService.name}</strong>{' '}
                  уже есть оформленные визиты ({deletingService.appointmentsCount}
                  ). Она будет скрыта из прайс-листа с сохранением истории.
                </>
              ) : (
                <>
                  Услуга{' '}
                  <strong className="text-primary">{deletingService.name}</strong>{' '}
                  ещё не использовалась в записях и будет удалена полностью.
                </>
              )}
            </p>
            <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
              <Button
                variant="secondary"
                disabled={deleteSubmitting}
                onClick={() => setDeletingService(null)}
              >
                Отмена
              </Button>
              <Button
                variant="danger"
                isLoading={deleteSubmitting}
                onClick={() => void handleConfirmDelete()}
              >
                {deletingService.appointmentsCount > 0
                  ? 'Скрыть услугу'
                  : 'Удалить'}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
