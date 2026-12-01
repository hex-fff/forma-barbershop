import type { HTMLAttributes, ReactNode } from 'react';

export type BadgeVariant = 'default' | 'success' | 'warning' | 'danger' | 'info';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  dot?: boolean;
  children: ReactNode;
}

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  default: 'bg-muted text-secondary border border-subtle/80',
  success: 'bg-status-success-bg text-status-success-text border border-status-success-text/15',
  warning: 'bg-status-warning-bg text-status-warning-text border border-status-warning-text/15',
  danger: 'bg-status-danger-bg text-status-danger-text border border-status-danger-text/15',
  info: 'bg-status-info-bg text-status-info-text border border-status-info-text/15',
};

const DOT_CLASSES: Record<BadgeVariant, string> = {
  default: 'bg-secondary',
  success: 'bg-status-success-text',
  warning: 'bg-status-warning-text',
  danger: 'bg-status-danger-text',
  info: 'bg-status-info-text',
};

export function Badge({
  variant = 'default',
  dot = false,
  className = '',
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium leading-none tracking-normal ${VARIANT_CLASSES[variant]} ${className}`}
      {...props}
    >
      {dot && (
        <span
          aria-hidden="true"
          className={`h-1.5 w-1.5 shrink-0 rounded-full ${DOT_CLASSES[variant]}`}
        />
      )}
      {children}
    </span>
  );
}
