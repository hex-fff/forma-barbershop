import { Scissors } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type ImgHTMLAttributes } from 'react';

export interface SafeImageProps extends ImgHTMLAttributes<HTMLImageElement> {
  wrapperClassName?: string;
  fallbackLabel?: string;
  fallbackSubLabel?: string;
  portrait?: boolean;
}

export function SafeImage({
  src,
  alt = '',
  className = 'h-full w-full object-cover',
  wrapperClassName = 'relative h-full w-full overflow-hidden bg-muted',
  fallbackLabel = 'FORMA',
  fallbackSubLabel,
  portrait = false,
  onLoad,
  onError,
  ...props
}: SafeImageProps) {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [status, setStatus] = useState<'loading' | 'loaded' | 'error'>(
    src ? 'loading' : 'error'
  );

  const syncFromElement = useCallback((el: HTMLImageElement | null) => {
    imgRef.current = el;
    if (el && el.complete && el.naturalWidth > 0) {
      setStatus('loaded');
    }
  }, []);

  useEffect(() => {
    if (!src) {
      setStatus('error');
      return;
    }

    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth > 0) {
      setStatus('loaded');
    } else {
      setStatus('loading');
    }
  }, [src]);

  const positionClass =
    portrait && !/\bobject-(top|center|bottom|left|right)\b/.test(className)
      ? 'object-top'
      : '';

  return (
    <div className={wrapperClassName}>
      {status === 'loading' && (
        <div
          aria-hidden="true"
          className="skeleton-shimmer absolute inset-0"
        />
      )}

      {status === 'error' || !src ? (
        <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-muted px-4 py-6 text-center">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-surface/80 text-secondary shadow-sm">
            <Scissors className="h-4 w-4" />
          </div>
          <span className="text-xs font-semibold tracking-[0.22em] text-primary/70">
            {fallbackLabel}
          </span>
          {fallbackSubLabel && (
            <span className="max-w-[160px] truncate text-[11px] text-secondary">
              {fallbackSubLabel}
            </span>
          )}
        </div>
      ) : (
        <>
          <img
            ref={syncFromElement}
            src={src}
            alt={alt}
            onLoad={(e) => {
              setStatus('loaded');
              onLoad?.(e);
            }}
            onError={(e) => {
              setStatus('error');
              onError?.(e);
            }}
            className={`transition-all duration-[450ms] ease-out-expo ${
              status === 'loaded'
                ? 'scale-100 opacity-100'
                : 'scale-[1.02] opacity-0'
            } ${positionClass} ${className}`}
            {...props}
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-[inherit] ring-1 ring-inset ring-black/5"
          />
        </>
      )}
    </div>
  );
}