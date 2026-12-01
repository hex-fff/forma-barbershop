import type { HTMLAttributes, ReactNode } from 'react';

type CardPadding = 'none' | 'sm' | 'md' | 'lg';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  padding?: CardPadding;
  hoverable?: boolean;
  children: ReactNode;
}

const PADDING_CLASSES: Record<CardPadding, string> = {
  none: '',
  sm: 'p-4 sm:p-5',
  md: 'p-6',
  lg: 'p-6 sm:p-8',
};

export function Card({
  padding = 'md',
  hoverable = false,
  className = '',
  children,
  ...props
}: CardProps) {
  return (
    <div
      className={`rounded-2xl border border-subtle/80 bg-surface shadow-[0_2px_24px_rgba(29,29,31,0.04)] ${PADDING_CLASSES[padding]} ${
        hoverable
          ? 'transition-all duration-300 ease-out hover:border-strong/80 hover:shadow-[0_10px_32px_rgba(29,29,31,0.06)]'
          : ''
      } ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
