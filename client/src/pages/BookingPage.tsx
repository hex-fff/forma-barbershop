import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import {
  BookingStepper,
  type BookingStepNumber,
} from '../components/booking/BookingStepper';
import { BookingSuccessView } from '../components/booking/BookingSuccessView';
import { BookingSummaryCard } from '../components/booking/BookingSummaryCard';
import { StepBarber } from '../components/booking/StepBarber';
import { StepConfirm } from '../components/booking/StepConfirm';
import { StepDateTime } from '../components/booking/StepDateTime';
import { StepServices } from '../components/booking/StepServices';
import { ClientLayout } from '../components/layout/ClientLayout';
import { Button } from '../components/ui';
import { useToast } from '../context/ToastContext';
import { ApiError, apiFetch } from '../lib/api';
import { getTodayIsoDateMoscow } from '../lib/format';
import type {
  Appointment,
  AvailableSlot,
  Barber,
  CreateAppointmentResponse,
  Service,
} from '../types';

const BOOKING_DRAFT_KEY = 'forma_booking_draft_v1';

interface BookingDraft {
  search: string;
  step: BookingStepNumber;
  maxReachedStep: BookingStepNumber;
  serviceIds: number[];
  barberId: number | null;
  hasChosenBarberStep: boolean;
  date: string | null;
  slot: AvailableSlot | null;
  notes: string;
  savedAt: number;
}

export function BookingPage() {
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const toast = useToast();

  const serviceIdParam = searchParams.get('serviceId');
  const serviceIdsParam = searchParams.get('serviceIds');
  const barberIdParam = searchParams.get('barberId');

  const [services, setServices] = useState<Service[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [servicesLoading, setServicesLoading] = useState(true);
  const [servicesError, setServicesError] = useState<string | null>(null);

  const [barbers, setBarbers] = useState<Barber[]>([]);
  const [barbersLoading, setBarbersLoading] = useState(true);
  const [barbersError, setBarbersError] = useState<string | null>(null);

  const [currentStep, setCurrentStep] = useState<BookingStepNumber>(1);
  const [maxReachedStep, setMaxReachedStep] = useState<BookingStepNumber>(1);
  const [stepDirection, setStepDirection] = useState<'forward' | 'backward'>(
    'forward'
  );

  const [selectedServiceIds, setSelectedServiceIds] = useState<number[]>([]);
  const [selectedBarberId, setSelectedBarberId] = useState<number | null>(null);
  const [hasChosenBarberStep, setHasChosenBarberStep] = useState(false);

  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<AvailableSlot | null>(null);
  const [notes, setNotes] = useState('');

  const [slotsRefreshNonce, setSlotsRefreshNonce] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [createdAppointment, setCreatedAppointment] =
    useState<Appointment | null>(null);

  const initializedKeyRef = useRef<string | null>(null);
  const notifiedInvalidKeyRef = useRef<string | null>(null);
  const prevStepRef = useRef<BookingStepNumber>(1);
  const stepperAreaRef = useRef<HTMLDivElement | null>(null);

  const loadServices = useCallback(async () => {
    setServicesLoading(true);
    setServicesError(null);
    try {
      const res = await apiFetch<{ services: Service[]; categories: string[] }>(
        '/api/services',
        { skipAuthEvent: true }
      );
      setServices(res.services);
      setCategories(res.categories);
    } catch (err) {
      setServicesError(
        err instanceof Error ? err.message : 'Не удалось загрузить услуги'
      );
    } finally {
      setServicesLoading(false);
    }
  }, []);

  const loadBarbers = useCallback(async () => {
    setBarbersLoading(true);
    setBarbersError(null);
    try {
      const res = await apiFetch<{ barbers: Barber[] }>('/api/barbers', {
        skipAuthEvent: true,
      });
      setBarbers(res.barbers);
    } catch (err) {
      setBarbersError(
        err instanceof Error ? err.message : 'Не удалось загрузить мастеров'
      );
    } finally {
      setBarbersLoading(false);
    }
  }, []);

  useEffect(() => {
    void Promise.all([loadServices(), loadBarbers()]);
  }, [loadServices, loadBarbers]);

  // Инициализация из возврата после авторизации или из query-параметров (?serviceId=, ?serviceIds=, ?barberId=)
  useEffect(() => {
    if (servicesLoading || barbersLoading) return;

    const currentSearch = location.search;
    const paramKey = `${serviceIdParam ?? ''}|${serviceIdsParam ?? ''}|${barberIdParam ?? ''}`;
    if (initializedKeyRef.current === paramKey) return;
    initializedKeyRef.current = paramKey;

    try {
      const rawDraft = sessionStorage.getItem(BOOKING_DRAFT_KEY);
      if (rawDraft) {
        sessionStorage.removeItem(BOOKING_DRAFT_KEY);
        const draft = JSON.parse(rawDraft) as BookingDraft;
        const isFresh = Date.now() - draft.savedAt < 30 * 60 * 1000;
        const draftMatchesUrl =
          draft.search === currentSearch || currentSearch === '';
        const validServiceIds = draft.serviceIds.filter((id) =>
          services.some((s) => s.id === id)
        );
        const validBarber =
          draft.barberId !== null &&
          barbers.some((b) => b.id === draft.barberId);
        const validDate =
          draft.date !== null && draft.date >= getTodayIsoDateMoscow();

        if (
          isFresh &&
          draftMatchesUrl &&
          validServiceIds.length > 0 &&
          validDate &&
          draft.slot
        ) {
          setSelectedServiceIds(validServiceIds);
          setSelectedBarberId(validBarber ? draft.barberId : null);
          setHasChosenBarberStep(true);
          setSelectedDate(draft.date);
          setSelectedSlot(draft.slot);
          setNotes(draft.notes || '');
          setCurrentStep(draft.step);
          prevStepRef.current = draft.step;
          setMaxReachedStep(draft.maxReachedStep);
          return;
        }
      }
    } catch {
      sessionStorage.removeItem(BOOKING_DRAFT_KEY);
    }

    const requestedServiceIds: number[] = [];
    let hadUnrecognizedServiceParam = false;

    if (serviceIdsParam !== null) {
      const parts = serviceIdsParam
        .split(',')
        .map((p) => p.trim())
        .filter(Boolean);
      if (parts.length === 0) {
        hadUnrecognizedServiceParam = true;
      } else {
        for (const part of parts) {
          const parsed = Number(part);
          if (Number.isInteger(parsed) && parsed > 0) {
            if (!requestedServiceIds.includes(parsed)) {
              requestedServiceIds.push(parsed);
            }
          } else {
            hadUnrecognizedServiceParam = true;
          }
        }
      }
    }

    if (serviceIdParam !== null) {
      const parsed = Number(serviceIdParam);
      if (Number.isInteger(parsed) && parsed > 0) {
        if (!requestedServiceIds.includes(parsed)) {
          requestedServiceIds.push(parsed);
        }
      } else {
        hadUnrecognizedServiceParam = true;
      }
    }

    const activeServiceIdSet = new Set(services.map((s) => s.id));
    const nextServiceIds = requestedServiceIds.filter((id) =>
      activeServiceIdSet.has(id)
    );
    const hasUnavailableService =
      !servicesError &&
      (hadUnrecognizedServiceParam ||
        nextServiceIds.length < requestedServiceIds.length);

    const parsedBarberId = barberIdParam ? Number(barberIdParam) : null;
    const matchedBarber =
      parsedBarberId && Number.isInteger(parsedBarberId)
        ? barbers.find((b) => b.id === parsedBarberId) ?? null
        : null;
    const hasInvalidBarber =
      barberIdParam !== null && !matchedBarber && !barbersError;

    if (
      (hasUnavailableService || hasInvalidBarber) &&
      notifiedInvalidKeyRef.current !== paramKey
    ) {
      notifiedInvalidKeyRef.current = paramKey;
      toast.info(
        nextServiceIds.length > 0
          ? 'Часть услуг или мастер из прошлого визита сейчас недоступны — подберите подходящие из списка'
          : 'Эта услуга или мастер сейчас недоступны — выберите подходящие из списка'
      );
    }

    const barberSupportsAllServices =
      matchedBarber !== null &&
      (nextServiceIds.length === 0 ||
        nextServiceIds.every((id) =>
          matchedBarber.services.some((s) => s.id === id)
        ));

    setSelectedServiceIds(nextServiceIds);
    setSelectedBarberId(
      barberSupportsAllServices && matchedBarber ? matchedBarber.id : null
    );
    setHasChosenBarberStep(barberSupportsAllServices && matchedBarber !== null);
    setSelectedDate(null);
    setSelectedSlot(null);
    setNotes('');
    setCurrentStep(1);
    prevStepRef.current = 1;
    setStepDirection('forward');
    setMaxReachedStep(
      nextServiceIds.length > 0 && barberSupportsAllServices && matchedBarber
        ? 3
        : 1
    );
  }, [
    servicesLoading,
    barbersLoading,
    servicesError,
    barbersError,
    services,
    barbers,
    serviceIdParam,
    serviceIdsParam,
    barberIdParam,
    location.search,
    toast,
  ]);

  // Защитный откат, чтобы Шаг 4 никогда не рендерился пустым без даты и слота
  useEffect(() => {
    if (currentStep === 4 && (!selectedDate || !selectedSlot)) {
      setStepDirection('backward');
      prevStepRef.current = 3;
      setCurrentStep(3);
    }
  }, [currentStep, selectedDate, selectedSlot]);

  const selectedServices = useMemo(() => {
    const byId = new Map(services.map((s) => [s.id, s]));
    return selectedServiceIds
      .map((id) => byId.get(id))
      .filter((s): s is Service => Boolean(s));
  }, [services, selectedServiceIds]);

  const selectedBarber = useMemo(
    () => barbers.find((b) => b.id === selectedBarberId) ?? null,
    [barbers, selectedBarberId]
  );

  const handleSelectSlot = useCallback((slot: AvailableSlot | null) => {
    setSelectedSlot(slot);
    if (slot === null) {
      setMaxReachedStep((prev) => Math.min(prev, 3) as BookingStepNumber);
    }
  }, []);

  const handleToggleService = (serviceId: number) => {
    const exists = selectedServiceIds.includes(serviceId);
    const nextIds = exists
      ? selectedServiceIds.filter((id) => id !== serviceId)
      : [...selectedServiceIds, serviceId];

    setSelectedServiceIds(nextIds);
    handleSelectSlot(null);

    if (selectedBarberId !== null) {
      const currentBarber = barbers.find((b) => b.id === selectedBarberId);
      const stillEligible =
        currentBarber &&
        nextIds.every((id) =>
          currentBarber.services.some((svc) => svc.id === id)
        );

      if (!stillEligible) {
        setSelectedBarberId(null);
        setMaxReachedStep((prev) => Math.min(prev, 2) as BookingStepNumber);
        toast.info(
          'Мастер сброшен на «Любой свободный», так как он не выполняет одну из выбранных услуг'
        );
      }
    }

    if (nextIds.length === 0) {
      setMaxReachedStep(1);
    }
  };

  const handleSelectBarber = (barberId: number | null) => {
    if (barberId !== selectedBarberId) {
      handleSelectSlot(null);
    }
    setSelectedBarberId(barberId);
    setHasChosenBarberStep(true);
  };

  const goToStep = useCallback((step: BookingStepNumber) => {
    if (step === 2 || step === 3) {
      setHasChosenBarberStep(true);
    }
    setStepDirection(step >= prevStepRef.current ? 'forward' : 'backward');
    prevStepRef.current = step;
    setCurrentStep(step);
    setMaxReachedStep((prev) => (step > prev ? step : prev));
    stepperAreaRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  }, []);

  const handleSaveDraftBeforeAuth = () => {
    const draft: BookingDraft = {
      search: location.search,
      step: currentStep,
      maxReachedStep,
      serviceIds: selectedServiceIds,
      barberId: selectedBarberId,
      hasChosenBarberStep,
      date: selectedDate,
      slot: selectedSlot,
      notes,
      savedAt: Date.now(),
    };
    sessionStorage.setItem(BOOKING_DRAFT_KEY, JSON.stringify(draft));
  };

  const handleSubmitBooking = async (contact: {
    clientName?: string;
    clientPhone?: string;
  }) => {
    if (!selectedDate || !selectedSlot || selectedServiceIds.length === 0) {
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiFetch<CreateAppointmentResponse>('/api/appointments', {
        method: 'POST',
        body: JSON.stringify({
          serviceIds: selectedServiceIds,
          barberId: selectedBarberId,
          date: selectedDate,
          startTime: selectedSlot.time,
          ...(contact.clientName ? { clientName: contact.clientName } : {}),
          ...(contact.clientPhone ? { clientPhone: contact.clientPhone } : {}),
          ...(notes.trim() ? { notes: notes.trim() } : {}),
        }),
      });

      sessionStorage.removeItem(BOOKING_DRAFT_KEY);
      setCreatedAppointment(res.appointment);
      toast.success(res.message || 'Вы успешно записаны!');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        return;
      }
      if (err instanceof ApiError && err.status === 409) {
        toast.error(err.message);
        handleSelectSlot(null);
        setSlotsRefreshNonce((n) => n + 1);
        setStepDirection('backward');
        prevStepRef.current = 3;
        setCurrentStep(3);
        stepperAreaRef.current?.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        });
      } else {
        toast.error(
          err instanceof Error
            ? err.message
            : 'Не удалось создать запись. Попробуйте снова'
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  const eligibleBarbersCount = useMemo(
    () =>
      barbers.filter((barber) =>
        selectedServiceIds.every((sid) =>
          barber.services.some((svc) => svc.id === sid)
        )
      ).length,
    [barbers, selectedServiceIds]
  );

  const summaryAction = useMemo(() => {
    if (currentStep === 1) {
      return {
        label: 'Выбрать мастера',
        disabled: selectedServiceIds.length === 0,
        onClick: () => goToStep(2),
      };
    }
    if (currentStep === 2) {
      return {
        label: 'Выбрать дату и время',
        disabled: eligibleBarbersCount === 0,
        onClick: () => goToStep(3),
      };
    }
    if (currentStep === 3) {
      return {
        label: 'К подтверждению',
        disabled: !selectedSlot,
        onClick: () => goToStep(4),
      };
    }
    return undefined;
  }, [
    currentStep,
    selectedServiceIds.length,
    eligibleBarbersCount,
    selectedSlot,
    goToStep,
  ]);

  const showMobileSummaryBar =
    !createdAppointment && currentStep !== 4 && selectedServices.length > 0;

  return (
    <ClientLayout>
      <section
        className={`mx-auto max-w-[1280px] px-4 py-8 sm:px-6 sm:py-12 lg:px-10 ${
          showMobileSummaryBar ? 'pb-28 lg:pb-16' : 'pb-16'
        }`}
      >
        {createdAppointment ? (
          <BookingSuccessView appointment={createdAppointment} />
        ) : (
          <div ref={stepperAreaRef} className="scroll-mt-24 space-y-8">
            <div className="space-y-5 border-b border-subtle/80 pb-6">
              <div>
                <p className="text-sm font-medium text-brand-warm">
                  Онлайн-запись · FORMA
                </p>
                <h1 className="mt-1.5 text-3xl font-semibold tracking-[-0.03em] text-primary sm:text-4xl">
                  Соберите ваш визит
                </h1>
              </div>

              <BookingStepper
                currentStep={currentStep}
                maxReachedStep={maxReachedStep}
                onSelectStep={goToStep}
              />

              {currentStep === 1 &&
                selectedServices.length > 0 &&
                selectedBarber && (
                  <div className="animate-fade-in flex flex-col justify-between gap-3 rounded-2xl border border-subtle/80 bg-surface px-4 py-3.5 shadow-[0_2px_12px_rgba(29,29,31,0.03)] sm:flex-row sm:items-center">
                    <div className="flex items-center gap-2.5 text-sm text-primary">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-status-success-text" />
                      <span>
                        Выбраны{' '}
                        <strong>
                          {selectedServices.map((s) => s.name).join(', ')}
                        </strong>{' '}
                        и мастер <strong>{selectedBarber.fullName}</strong>
                      </span>
                    </div>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => goToStep(3)}
                    >
                      <span className="inline-flex items-center gap-1.5">
                        Сразу выбрать дату и время
                        <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    </Button>
                  </div>
                )}

              {currentStep === 1 &&
                selectedServices.length === 0 &&
                selectedBarber && (
                  <div className="animate-fade-in flex items-center gap-2.5 rounded-2xl border border-subtle/80 bg-surface px-4 py-3 text-sm text-secondary">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-brand-warm" />
                    <span>
                      Мастер <strong className="text-primary">{selectedBarber.fullName}</strong>{' '}
                      уже отмечен — выберите нужные услуги, и мы покажем его
                      свободные окна.
                    </span>
                  </div>
                )}
            </div>

            <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
              <div className="min-w-0 lg:col-span-8">
                <div
                  key={currentStep}
                  className={
                    stepDirection === 'forward'
                      ? 'animate-step-forward'
                      : 'animate-step-backward'
                  }
                >
                  {currentStep === 1 && (
                    <StepServices
                      services={services}
                      categories={categories}
                      selectedServiceIds={selectedServiceIds}
                      contextBarber={selectedBarber}
                      isLoading={servicesLoading}
                      error={servicesError}
                      onRetry={() => void loadServices()}
                      onToggleService={handleToggleService}
                      onNext={() => goToStep(2)}
                    />
                  )}

                  {currentStep === 2 && (
                    <StepBarber
                      barbers={barbers}
                      selectedServiceIds={selectedServiceIds}
                      selectedBarberId={selectedBarberId}
                      isLoading={barbersLoading}
                      error={barbersError}
                      onRetry={() => void loadBarbers()}
                      onSelectBarber={handleSelectBarber}
                      onBack={() => goToStep(1)}
                      onNext={() => goToStep(3)}
                    />
                  )}

                  {currentStep === 3 && (
                    <StepDateTime
                      selectedServiceIds={selectedServiceIds}
                      selectedBarberId={selectedBarberId}
                      selectedDate={selectedDate}
                      selectedSlot={selectedSlot}
                      refreshNonce={slotsRefreshNonce}
                      onSelectDate={(date) => setSelectedDate(date)}
                      onSelectSlot={handleSelectSlot}
                      onBack={() => goToStep(2)}
                      onNext={() => goToStep(4)}
                    />
                  )}

                  {currentStep === 4 && selectedDate && selectedSlot && (
                    <StepConfirm
                      selectedServices={selectedServices}
                      selectedBarber={selectedBarber}
                      selectedDate={selectedDate}
                      selectedSlot={selectedSlot}
                      notes={notes}
                      submitting={submitting}
                      onChangeNotes={setNotes}
                      onGoToStep={goToStep}
                      onSaveDraftBeforeAuth={handleSaveDraftBeforeAuth}
                      onSubmit={(contact) => void handleSubmitBooking(contact)}
                    />
                  )}
                </div>
              </div>

              <div className="lg:col-span-4">
                <BookingSummaryCard
                  step={currentStep}
                  selectedServices={selectedServices}
                  selectedBarber={selectedBarber}
                  hasChosenBarberStep={hasChosenBarberStep}
                  selectedDate={selectedDate}
                  selectedSlot={selectedSlot}
                  actionLabel={summaryAction?.label}
                  actionDisabled={summaryAction?.disabled}
                  onAction={summaryAction?.onClick}
                />
              </div>
            </div>
          </div>
        )}
      </section>
    </ClientLayout>
  );
}