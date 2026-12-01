import { ChevronDown } from 'lucide-react';
import { forwardRef, useId, type SelectHTMLAttributes } from 'react';

export interface SelectProps
  extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'size'> {
  label?: string;
  error?: string;
  hint?: string;
  size?: 'sm' | 'md';
  wrapperClassName?: string;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  (
    {
      label,
      error,
      hint,
      size = 'md',
      id,
      className = '',
      wrapperClassName = 'w-full',
      style,
      children,
      ...props
    },
    ref
  ) => {
    const generatedId = useId();
    const selectId = id ?? generatedId;

    const sizeClasses =
      size === 'sm'
        ? 'h-9 py-[9px] leading-[16px] text-xs font-medium'
        : 'h-12 py-[13px] leading-[20px] text-sm';

    return (
      <div className={`space-y-1.5 ${wrapperClassName}`}>
        {label && (
          <label
            htmlFor={selectId}
            className="block text-xs font-medium text-secondary"
          >
            {label}
          </label>
        )}

        <div className="relative">
          <select
            ref={ref}
            id={selectId}
            aria-invalid={Boolean(error)}
            style={{
              WebkitAppearance: 'none',
              MozAppearance: 'none',
              appearance: 'none',
              ...style,
            }}
            className={`forma-select block w-full appearance-none rounded-xl border bg-surface px-3.5 pr-10 text-primary transition-colors focus:outline-none disabled:cursor-not-allowed disabled:bg-muted disabled:text-secondary ${sizeClasses} ${
              error
                ? 'border-status-danger-text focus:border-status-danger-text focus:ring-2 focus:ring-status-danger-text/15'
                : 'border-subtle focus:border-strong focus:ring-2 focus:ring-primary/10'
            } ${className}`}
            {...props}
          >
            {children}
          </select>

          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-3 flex items-center"
          >
            <ChevronDown className="h-4 w-4 text-secondary" />
          </span>
        </div>

        {error ? (
          <p className="text-xs text-status-danger-text">{error}</p>
        ) : hint ? (
          <p className="text-xs text-secondary">{hint}</p>
        ) : null}
      </div>
    );
  }
);

Select.displayName = 'Select';
