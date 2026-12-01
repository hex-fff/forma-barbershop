import { forwardRef, useId, type InputHTMLAttributes, type ReactNode } from 'react';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  rightElement?: ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, hint, rightElement, id, className = '', ...props }, ref) => {
    const generatedId = useId();
    const inputId = id ?? generatedId;

    return (
      <div className="w-full space-y-1.5">
        {label && (
          <label
            htmlFor={inputId}
            className="block text-xs font-medium text-secondary"
          >
            {label}
          </label>
        )}

        <div className="relative">
          <input
            ref={ref}
            id={inputId}
            aria-invalid={Boolean(error)}
            className={`h-12 w-full rounded-xl border bg-surface px-4 text-sm text-primary placeholder:text-secondary/55 transition-all duration-200 focus:outline-none ${
              rightElement ? 'pr-11' : ''
            } ${
              error
                ? 'border-status-danger-text focus:border-status-danger-text focus:ring-2 focus:ring-status-danger-text/15'
                : 'border-subtle focus:border-strong focus:ring-2 focus:ring-primary/10'
            } disabled:cursor-not-allowed disabled:bg-muted/60 disabled:text-secondary ${className}`}
            {...props}
          />

          {rightElement && (
            <div className="absolute inset-y-0 right-0 flex items-center pr-3.5">
              {rightElement}
            </div>
          )}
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

Input.displayName = 'Input';
