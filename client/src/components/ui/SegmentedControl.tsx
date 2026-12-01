import { useCallback, useLayoutEffect, useRef, useState } from 'react';

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  count?: number;
}

interface SegmentedControlProps<T extends string> {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel?: string;
  fullWidth?: boolean;
  variant?: 'light' | 'dark';
  className?: string;
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  fullWidth = false,
  variant = 'light',
  className = '',
}: SegmentedControlProps<T>) {
  const listRef = useRef<HTMLDivElement | null>(null);
  const tabRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const [indicator, setIndicator] = useState<{ left: number; width: number }>({
    left: 0,
    width: 0,
  });
  const [animateIndicator, setAnimateIndicator] = useState(false);
  const hasInteractedRef = useRef(false);

  const measureIndicator = useCallback(() => {
    const activeEl = tabRefs.current.get(value);
    const listEl = listRef.current;
    if (!activeEl || !listEl) return;

    const nextLeft = activeEl.offsetLeft;
    const nextWidth = activeEl.offsetWidth;

    setIndicator((prev) =>
      prev.left === nextLeft && prev.width === nextWidth
        ? prev
        : { left: nextLeft, width: nextWidth }
    );
  }, [value]);

  useLayoutEffect(() => {
    measureIndicator();
    const frameId = window.requestAnimationFrame(() => {
      setAnimateIndicator(true);
    });
    return () => window.cancelAnimationFrame(frameId);
  }, [measureIndicator, options]);

  useLayoutEffect(() => {
    const listEl = listRef.current;
    if (!listEl || typeof ResizeObserver === 'undefined') return;

    const observer = new ResizeObserver(() => {
      measureIndicator();
    });
    observer.observe(listEl);
    for (const btn of tabRefs.current.values()) {
      observer.observe(btn);
    }

    return () => observer.disconnect();
  }, [measureIndicator, options]);

  useLayoutEffect(() => {
    if (!hasInteractedRef.current) return;
    const activeEl = tabRefs.current.get(value);
    activeEl?.scrollIntoView({
      behavior: 'smooth',
      inline: 'nearest',
      block: 'nearest',
    });
  }, [value]);

  return (
    <div
      className={`no-scrollbar max-w-full overflow-x-auto ${fullWidth ? 'w-full' : ''} ${className}`}
    >
      <div
        ref={listRef}
        role="tablist"
        aria-label={ariaLabel}
        className={`relative inline-flex items-center gap-0.5 rounded-full p-1 sm:gap-1 ${
          variant === 'dark'
            ? 'border border-white/10 bg-white/10'
            : 'bg-muted'
        } ${
          fullWidth ? 'grid w-full auto-cols-fr grid-flow-col' : 'min-w-max'
        }`}
      >
        {indicator.width > 0 && (
          <span
            aria-hidden="true"
            style={{
              width: `${indicator.width}px`,
              transform: `translate3d(${indicator.left}px, 0, 0)`,
            }}
            className={`pointer-events-none absolute inset-y-1 left-0 rounded-full bg-surface shadow-sm ${
              animateIndicator
                ? 'transition-[transform,width] duration-[280ms] ease-out-expo'
                : ''
            }`}
          />
        )}

        {options.map((option) => {
          const isActive = option.value === value;
          return (
            <button
              key={option.value}
              ref={(el) => {
                if (el) {
                  tabRefs.current.set(option.value, el);
                } else {
                  tabRefs.current.delete(option.value);
                }
              }}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => {
                hasInteractedRef.current = true;
                onChange(option.value);
              }}
              className={`relative z-10 inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-[13px] font-medium transition-colors duration-200 active:scale-[0.98] sm:px-4 sm:py-2 sm:text-sm ${
                variant === 'dark'
                  ? isActive
                    ? 'text-primary'
                    : 'text-white/75 hover:text-white'
                  : isActive
                    ? 'text-primary'
                    : 'text-secondary hover:text-primary'
              }`}
            >
              <span>{option.label}</span>
              {option.count !== undefined && (
                <span
                  className={`tabular-nums text-xs ${
                    isActive ? 'text-secondary' : 'text-secondary/80'
                  }`}
                >
                  {option.count}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}