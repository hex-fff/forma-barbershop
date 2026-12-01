import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import type { GalleryItem } from '../../types';
import { SafeImage } from '../ui';

interface GalleryLightboxProps {
  items: GalleryItem[];
  activeIndex: number | null;
  onClose: () => void;
  onChangeIndex: (index: number) => void;
}

const CATEGORY_LABELS: Record<GalleryItem['category'], string> = {
  HAIRCUT: 'Стрижки',
  INTERIOR: 'Интерьер',
};

const SWIPE_HORIZONTAL_THRESHOLD_PX = 48;
const SWIPE_DOWN_CLOSE_THRESHOLD_PX = 84;

export function GalleryLightbox({
  items,
  activeIndex,
  onClose,
  onChangeIndex,
}: GalleryLightboxProps) {
  const isOpen = activeIndex !== null && items[activeIndex] !== undefined;
  const swipeRef = useRef<{
    active: boolean;
    pointerId: number | null;
    startX: number;
    startY: number;
  }>({ active: false, pointerId: null, startX: 0, startY: 0 });
  const [dragOffsetY, setDragOffsetY] = useState(0);

  const goPrev = useCallback(() => {
    if (activeIndex === null || items.length <= 1) return;
    onChangeIndex((activeIndex - 1 + items.length) % items.length);
  }, [activeIndex, items.length, onChangeIndex]);

  const goNext = useCallback(() => {
    if (activeIndex === null || items.length <= 1) return;
    onChangeIndex((activeIndex + 1) % items.length);
  }, [activeIndex, items.length, onChangeIndex]);

  useEffect(() => {
    if (!isOpen || activeIndex === null) return;
    setDragOffsetY(0);

    const prevOverflow = document.body.style.overflow;
    const prevPaddingRight = document.body.style.paddingRight;
    const scrollbarWidth =
      window.innerWidth - document.documentElement.clientWidth;

    document.body.style.overflow = 'hidden';
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowLeft') {
        goPrev();
      } else if (e.key === 'ArrowRight') {
        goNext();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.body.style.paddingRight = prevPaddingRight;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, activeIndex, onClose, goPrev, goNext]);

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    swipeRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
    };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore synthetic pointer capture failure
    }
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const state = swipeRef.current;
    if (!state.active || state.pointerId !== e.pointerId) return;
    const dx = e.clientX - state.startX;
    const dy = e.clientY - state.startY;
    if (dy > 10 && Math.abs(dy) > Math.abs(dx)) {
      setDragOffsetY(Math.max(0, dy));
    }
  };

  const handlePointerEnd = (e: ReactPointerEvent<HTMLDivElement>) => {
    const state = swipeRef.current;
    if (!state.active || state.pointerId !== e.pointerId) return;
    state.active = false;
    state.pointerId = null;

    const dx = e.clientX - state.startX;
    const dy = e.clientY - state.startY;

    if (dy >= SWIPE_DOWN_CLOSE_THRESHOLD_PX && Math.abs(dy) > Math.abs(dx)) {
      setDragOffsetY(0);
      onClose();
      return;
    }

    setDragOffsetY(0);

    if (
      Math.abs(dx) >= SWIPE_HORIZONTAL_THRESHOLD_PX &&
      Math.abs(dx) > Math.abs(dy)
    ) {
      if (dx < 0) {
        goNext();
      } else {
        goPrev();
      }
    }
  };

  if (!isOpen || activeIndex === null) return null;

  const current = items[activeIndex];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Просмотр фотографии"
      className="animate-backdrop-in fixed inset-0 z-50 flex flex-col justify-between bg-primary/90 p-4 text-surface backdrop-blur-md sm:p-8"
      onClick={onClose}
    >
      <div
        className="flex items-center justify-between"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 text-xs font-medium text-surface/85">
          <span className="tabular-nums">
            {activeIndex + 1} из {items.length}
          </span>
          <span className="h-3.5 w-px bg-surface/25" aria-hidden="true" />
          <span>{CATEGORY_LABELS[current.category]}</span>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Закрыть просмотр"
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-surface/20 bg-surface/10 text-surface transition-all duration-200 hover:bg-surface/20 active:scale-95"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div
        className="relative my-4 flex flex-1 touch-none select-none items-center justify-center gap-4"
        onClick={(e) => e.stopPropagation()}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        style={
          dragOffsetY > 0
            ? {
                transform: `translate3d(0, ${dragOffsetY}px, 0)`,
                opacity: Math.max(0.4, 1 - dragOffsetY / 320),
              }
            : undefined
        }
      >
        {items.length > 1 && (
          <button
            type="button"
            onClick={goPrev}
            aria-label="Предыдущее фото"
            className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-full border border-surface/25 bg-surface/10 text-surface transition-all duration-200 hover:bg-surface/20 active:scale-95 sm:inline-flex"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
        )}

        <div key={current.id} className="animate-fade-in">
          <SafeImage
            src={current.imageUrl}
            alt={current.caption}
            fallbackSubLabel={current.caption}
            draggable={false}
            wrapperClassName="relative flex max-h-[75vh] max-w-full items-center justify-center overflow-hidden rounded-2xl bg-primary/40 shadow-2xl"
            className="max-h-[75vh] max-w-full rounded-2xl object-contain"
          />
        </div>

        {items.length > 1 && (
          <button
            type="button"
            onClick={goNext}
            aria-label="Следующее фото"
            className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-full border border-surface/25 bg-surface/10 text-surface transition-all duration-200 hover:bg-surface/20 active:scale-95 sm:inline-flex"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        )}
      </div>

      <div
        className="flex flex-col items-center gap-3 pb-[env(safe-area-inset-bottom)] text-center"
        onClick={(e) => e.stopPropagation()}
      >
        <p className="max-w-lg text-sm text-surface/90 sm:text-base">
          {current.caption}
        </p>
        {items.length > 1 && (
          <div className="flex items-center gap-3 sm:hidden">
            <button
              type="button"
              onClick={goPrev}
              aria-label="Предыдущее фото"
              className="inline-flex h-10 w-12 items-center justify-center rounded-full border border-surface/25 bg-surface/10 text-surface active:scale-95"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Следующее фото"
              className="inline-flex h-10 w-12 items-center justify-center rounded-full border border-surface/25 bg-surface/10 text-surface active:scale-95"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}