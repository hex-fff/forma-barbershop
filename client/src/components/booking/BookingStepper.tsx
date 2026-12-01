import { Check } from 'lucide-react';
import { useEffect, useRef } from 'react';

export type BookingStepNumber = 1 | 2 | 3 | 4;

interface BookingStepperProps {
  currentStep: BookingStepNumber;
  maxReachedStep: BookingStepNumber;
  onSelectStep: (step: BookingStepNumber) => void;
}

const STEPS: { number: BookingStepNumber; label: string }[] = [
  { number: 1, label: 'Услуги' },
  { number: 2, label: 'Мастер' },
  { number: 3, label: 'Дата и время' },
  { number: 4, label: 'Подтверждение' },
];

export function BookingStepper({
  currentStep,
  maxReachedStep,
  onSelectStep,
}: BookingStepperProps) {
  const activeStepRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    activeStepRef.current?.scrollIntoView({
      behavior: 'smooth',
      inline: 'center',
      block: 'nearest',
    });
  }, [currentStep]);

  return (
    <nav aria-label="Этапы записи" className="no-scrollbar overflow-x-auto pb-1">
      <ol className="flex min-w-max items-center gap-2 sm:gap-2.5">
        {STEPS.map((step, idx) => {
          const isCurrent = step.number === currentStep;
          const isCompleted = step.number < currentStep;
          const isClickable = step.number <= maxReachedStep && !isCurrent;
          const isConnectorFilled = currentStep > step.number;

          return (
            <li key={step.number} className="flex items-center gap-2 sm:gap-2.5">
              <button
                ref={isCurrent ? activeStepRef : undefined}
                type="button"
                disabled={!isClickable}
                onClick={() => {
                  if (isClickable) onSelectStep(step.number);
                }}
                aria-current={isCurrent ? 'step' : undefined}
                className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[13px] font-medium transition-all duration-200 ease-out-expo sm:gap-2.5 sm:px-3.5 sm:py-2 sm:text-sm ${
                  isCurrent
                    ? 'border-accent bg-accent text-surface shadow-[0_2px_10px_rgba(29,29,31,0.12)]'
                    : isCompleted
                      ? 'border-subtle bg-surface text-primary hover:border-strong hover:bg-muted/60 active:scale-[0.98]'
                      : step.number <= maxReachedStep
                        ? 'border-subtle bg-surface text-secondary hover:border-strong hover:text-primary active:scale-[0.98]'
                        : 'cursor-default border-subtle/60 bg-main text-secondary/65'
                }`}
              >
                <span
                  className={`flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-semibold tabular-nums transition-colors duration-200 ${
                    isCurrent
                      ? 'bg-white/20 text-surface'
                      : isCompleted
                        ? 'bg-status-success-bg text-status-success-text'
                        : 'bg-muted text-secondary'
                  }`}
                >
                  {isCompleted ? (
                    <Check className="h-3 w-3" strokeWidth={2.5} />
                  ) : (
                    step.number
                  )}
                </span>
                <span>{step.label}</span>
              </button>

              {idx < STEPS.length - 1 && (
                <span
                  aria-hidden="true"
                  className="relative hidden h-[2px] w-6 overflow-hidden rounded-full bg-subtle sm:inline-block"
                >
                  <span
                    className={`absolute inset-0 origin-left rounded-full bg-accent transition-transform duration-300 ease-out-expo ${
                      isConnectorFilled ? 'scale-x-100' : 'scale-x-0'
                    }`}
                  />
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}