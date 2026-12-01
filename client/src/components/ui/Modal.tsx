import { X } from 'lucide-react';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  children: ReactNode;
  maxWidthClass?: string;
  disableClose?: boolean;
}

const EXIT_DURATION_MS = 200;
const DISMISS_DISTANCE_PX = 96;
const DISMISS_VELOCITY_PX_MS = 0.45;

function getFocusableElements(container: HTMLElement): HTMLElement[] {
  const selector = [
    'a[href]',
    'button:not([disabled])',
    'textarea:not([disabled])',
    'input:not([disabled])',
    'select:not([disabled])',
    '[tabindex]:not([tabindex="-1"])',
  ].join(',');

  return Array.from(container.querySelectorAll<HTMLElement>(selector)).filter(
    (el) => el.offsetParent !== null
  );
}

export function Modal({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
  maxWidthClass = 'max-w-lg',
  disableClose = false,
}: ModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const bodyScrollRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const disableCloseRef = useRef(disableClose);
  disableCloseRef.current = disableClose;

  const [rendered, setRendered] = useState(isOpen);
  const [exiting, setExiting] = useState(false);
  const [isMobileSheet, setIsMobileSheet] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 640 : false
  );

  // Swipe-to-dismiss state для мобильной нижней шторки
  const dragStateRef = useRef<{
    active: boolean;
    startY: number;
    startTime: number;
    pointerId: number | null;
  }>({ active: false, startY: 0, startTime: 0, pointerId: null });
  const [dragY, setDragY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 639px)');
    const update = () => setIsMobileSheet(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    if (isOpen) {
      setRendered(true);
      setExiting(false);
      setDragY(0);
      setIsDragging(false);
      return;
    }

    if (!rendered) return;

    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    if (reducedMotion) {
      setRendered(false);
      setExiting(false);
      return;
    }

    setExiting(true);
    const timer = window.setTimeout(() => {
      setRendered(false);
      setExiting(false);
      setDragY(0);
    }, EXIT_DURATION_MS);

    return () => window.clearTimeout(timer);
  }, [isOpen, rendered]);

  const requestClose = useCallback(() => {
    if (!disableCloseRef.current) {
      onCloseRef.current();
    }
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    previousFocusRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    const previousOverflow = document.body.style.overflow;
    const previousPaddingRight = document.body.style.paddingRight;
    const scrollbarWidth =
      window.innerWidth - document.documentElement.clientWidth;

    document.body.style.overflow = 'hidden';
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }

    const focusTimer = window.setTimeout(() => {
      const container = dialogRef.current;
      if (!container) return;
      const focusables = getFocusableElements(container);
      if (focusables.length > 0) {
        focusables[0].focus();
      } else {
        container.focus();
      }
    }, 10);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        requestClose();
        return;
      }

      if (e.key === 'Tab' && dialogRef.current) {
        const focusables = getFocusableElements(dialogRef.current);
        if (focusables.length === 0) {
          e.preventDefault();
          return;
        }
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = previousOverflow;
      document.body.style.paddingRight = previousPaddingRight;
      window.removeEventListener('keydown', handleKeyDown);
      previousFocusRef.current?.focus();
    };
  }, [isOpen, requestClose]);

  const handleDragStart = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!isMobileSheet || disableClose || exiting) return;
    if ((e.target as HTMLElement).closest('button')) return;

    dragStateRef.current = {
      active: true,
      startY: e.clientY,
      startTime: performance.now(),
      pointerId: e.pointerId,
    };
    setIsDragging(true);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore synthetic pointer capture failure
    }
  };

  const handleDragMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const state = dragStateRef.current;
    if (!state.active || state.pointerId !== e.pointerId) return;
    const dy = Math.max(0, e.clientY - state.startY);
    setDragY(dy);
  };

  const finishDrag = (e: ReactPointerEvent<HTMLDivElement>) => {
    const state = dragStateRef.current;
    if (!state.active || state.pointerId !== e.pointerId) return;
    state.active = false;
    state.pointerId = null;
    setIsDragging(false);

    const dy = Math.max(0, e.clientY - state.startY);
    const elapsed = Math.max(performance.now() - state.startTime, 1);
    const velocity = dy / elapsed;

    if (dy >= DISMISS_DISTANCE_PX || velocity >= DISMISS_VELOCITY_PX_MS) {
      setDragY(typeof window !== 'undefined' ? window.innerHeight : 600);
      requestClose();
    } else {
      setDragY(0);
    }
  };

  if (!rendered) return null;

  const panelAnimClass = exiting
    ? isMobileSheet
      ? 'animate-sheet-out'
      : 'animate-modal-out'
    : isMobileSheet
      ? 'animate-sheet-in'
      : 'animate-modal-in';

  const inlineTransformStyle =
    isMobileSheet && (isDragging || dragY > 0)
      ? {
          transform: `translate3d(0, ${dragY}px, 0)`,
          transition: isDragging
            ? 'none'
            : 'transform 220ms var(--ease-out-expo)',
        }
      : undefined;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title || 'Модальное окно'}
      className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4"
    >
      <div
        className={`fixed inset-0 bg-primary/35 backdrop-blur-sm ${
          exiting ? 'animate-backdrop-out' : 'animate-backdrop-in'
        }`}
        onClick={requestClose}
        aria-hidden="true"
      />

      <div
        ref={dialogRef}
        tabIndex={-1}
        style={inlineTransformStyle}
        className={`${dragY === 0 && !isDragging ? panelAnimClass : ''} relative z-10 flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-3xl border border-b-0 border-subtle/80 bg-surface shadow-[0_24px_64px_rgba(29,29,31,0.16)] focus:outline-none sm:max-h-[90vh] sm:rounded-3xl sm:border-b ${maxWidthClass}`}
      >
        <div
          onPointerDown={handleDragStart}
          onPointerMove={handleDragMove}
          onPointerUp={finishDrag}
          onPointerCancel={finishDrag}
          className="shrink-0 touch-none select-none border-b border-subtle/80 px-5 pb-4 pt-3 sm:select-auto sm:px-6 sm:py-5"
        >
          <div className="mb-2.5 flex justify-center sm:hidden" aria-hidden="true">
            <span className="h-1 w-10 rounded-full bg-strong/75" />
          </div>

          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              {subtitle && (
                <p className="mb-1 text-xs font-medium text-secondary">
                  {subtitle}
                </p>
              )}
              {title && (
                <h2 className="text-xl font-semibold tracking-[-0.02em] text-primary">
                  {title}
                </h2>
              )}
            </div>
            <button
              type="button"
              disabled={disableClose}
              onClick={requestClose}
              aria-label="Закрыть"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted/70 text-secondary transition-all duration-200 hover:bg-muted hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div
          ref={bodyScrollRef}
          className="overflow-y-auto px-5 py-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:px-6"
        >
          {children}
        </div>
      </div>
    </div>
  );
}