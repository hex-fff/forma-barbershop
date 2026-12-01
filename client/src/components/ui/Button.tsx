import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { Spinner } from './Spinner';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  fullWidth?: boolean;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-accent text-surface border border-accent shadow-[0_2px_10px_rgba(29,29,31,0.12)] hover:bg-accent-hover hover:border-accent-hover',
  secondary:
    'bg-surface text-primary border border-subtle shadow-[0_1px_4px_rgba(29,29,31,0.03)] hover:border-strong hover:bg-muted/60',
  ghost:
    'bg-transparent text-primary border border-transparent hover:bg-muted/80',
  danger:
    'bg-status-danger-bg text-status-danger-text border border-status-danger-text/15 hover:bg-status-danger-text hover:text-surface',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'h-9 px-4 text-xs font-medium gap-1.5',
  md: 'h-11 px-5 text-sm font-medium gap-2',
  lg: 'h-12 px-7 text-sm font-medium gap-2',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = 'primary',
      size = 'md',
      isLoading = false,
      fullWidth = false,
      disabled,
      className = '',
      children,
      type = 'button',
      ...props
    },
    ref
  ) => {
    const isDisabled = disabled || isLoading;

    return (
      <button
        ref={ref}
        type={type}
        disabled={isDisabled}
        className={`inline-flex items-center justify-center rounded-full transition-all duration-300 ease-out-expo active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 disabled:pointer-events-none disabled:opacity-50 ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${
          fullWidth ? 'w-full' : ''
        } ${className}`}
        {...props}
      >
        {isLoading && <Spinner size="sm" />}
        <span>{children}</span>
      </button>
    );
  }
);

Button.displayName = 'Button';
