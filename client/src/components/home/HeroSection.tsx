import { ArrowUpRight, Maximize2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch } from '../../lib/api';
import {
  formatCountRu,
  getCurrentMoscowMinutes,
  getTodayIsoDateMoscow,
} from '../../lib/format';
import type {
  AvailableDaysResponse,
  AvailableSlotsResponse,
  GalleryItem,
} from '../../types';
import { Button, Reveal, SafeImage } from '../ui';
import { GalleryLightbox } from './GalleryLightbox';

interface HeroSectionProps {
  barberCount: number | null;
  averageRating: number | null;
  firstServiceId: number | null;
}

const HERO_IMAGE_URL =
  'https://images.pexels.com/photos/3993307/pexels-photo-3993307.jpeg?auto=compress&cs=tinysrgb&w=1200';

const HERO_LIGHTBOX_ITEMS: GalleryItem[] = [
  {
    id: 0,
    imageUrl: HERO_IMAGE_URL,
    caption: 'Студия FORMA · Малая Бронная, 18',
    category: 'INTERIOR',
  },
];

export function HeroSection({
  barberCount,
  averageRating,
  firstServiceId,
}: HeroSectionProps) {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [moscowMinutes, setMoscowMinutes] = useState<number>(() =>
    getCurrentMoscowMinutes()
  );
  const [todayDate, setTodayDate] = useState<string>(() =>
    getTodayIsoDateMoscow()
  );
  const [nearestHint, setNearestHint] = useState<{
    text: string;
    to: string;
  } | null>(null);

  useEffect(() => {
    const syncClock = () => {
      setMoscowMinutes(getCurrentMoscowMinutes());
      setTodayDate(getTodayIsoDateMoscow());
    };
    const timer = window.setInterval(syncClock, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const isOpenNow = moscowMinutes >= 10 * 60 && moscowMinutes < 20 * 60;

  useEffect(() => {
    if (!firstServiceId || !isOpenNow) {
      setNearestHint(null);
      return;
    }

    let active = true;
    const qsDays = new URLSearchParams({
      serviceIds: String(firstServiceId),
      days: '2',
    });

    apiFetch<AvailableDaysResponse>(`/api/slots/days?${qsDays.toString()}`, {
      skipAuthEvent: true,
    })
      .then(async (daysRes) => {
        if (!active) return;
        const nearest = daysRes.nearestAvailableDate;
        if (!nearest) {
          setNearestHint(null);
          return;
        }

        if (nearest === daysRes.todayDate) {
          const qsSlots = new URLSearchParams({
            date: nearest,
            serviceIds: String(firstServiceId),
          });
          const slotsRes = await apiFetch<AvailableSlotsResponse>(
            `/api/slots?${qsSlots.toString()}`,
            { skipAuthEvent: true }
          );
          if (!active) return;
          const firstSlot = slotsRes.slots[0];
          if (firstSlot) {
            setNearestHint({
              text: `Ближайшее окно сегодня в ${firstSlot.time}`,
              to: `/booking?serviceId=${firstServiceId}`,
            });
            return;
          }
        }

        setNearestHint({
          text: 'Ближайшая запись завтра',
          to: `/booking?serviceId=${firstServiceId}`,
        });
      })
      .catch(() => {
        if (active) setNearestHint(null);
      });

    return () => {
      active = false;
    };
  }, [firstServiceId, isOpenNow, todayDate]);

  const statusText = isOpenNow
    ? 'Открыты сегодня до 20:00'
    : moscowMinutes < 10 * 60
      ? 'Откроемся сегодня в 10:00 · онлайн-запись открыта сейчас'
      : 'Откроемся завтра в 10:00 · онлайн-запись открыта сейчас';

  const scrollToServices = () => {
    const el = document.getElementById('services');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const resolvedMastersCount = barberCount ?? 3;
  const resolvedRating = averageRating !== null ? averageRating.toFixed(1) : '5.0';

  return (
    <section className="relative overflow-hidden bg-main bg-[radial-gradient(ellipse_at_top_right,rgb(var(--bg-muted)/0.65),transparent_60%)] pb-14 pt-8 lg:pb-20 lg:pt-14">
      <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-10 xl:px-12">
        <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-14">
          <div className="lg:col-span-6">
          <Reveal>
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-2.5 rounded-full border border-subtle/80 bg-surface/90 px-4 py-1.5 shadow-[0_1px_8px_rgba(29,29,31,0.03)]">
                <span
                  aria-hidden="true"
                  className={`h-2 w-2 rounded-full ${
                    isOpenNow ? 'bg-status-success-text' : 'bg-secondary/60'
                  }`}
                />
                <span className="text-xs font-medium text-secondary sm:text-[13px]">
                  {statusText}
                </span>
              </div>

              {nearestHint && (
                <Link
                  to={nearestHint.to}
                  className="inline-flex items-center gap-1.5 rounded-full border border-subtle/80 bg-muted/70 px-3.5 py-1.5 text-xs font-medium tabular-nums text-primary transition-colors hover:border-strong hover:bg-surface sm:text-[13px]"
                >
                  <span>{nearestHint.text}</span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-brand-warm" />
                </Link>
              )}
            </div>

            <h1 className="mt-6 text-4xl font-semibold leading-[1.04] tracking-[-0.035em] text-primary sm:text-6xl lg:text-[64px] xl:text-[72px]">
              Стрижка, которая
              <br />
              ощущается вашей.
            </h1>

            <p className="mt-6 max-w-xl text-base leading-relaxed text-secondary sm:text-lg">
              Пространство в центре Москвы на Малой Бронной, 18, где никуда не
              торопятся, слышат с полуслова и строят форму, которая легко
              укладывается и красиво держится неделями.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link to="/booking">
                <Button size="lg">
                  <span className="inline-flex items-center gap-2">
                    Записаться онлайн
                    <ArrowUpRight className="h-4 w-4" />
                  </span>
                </Button>
              </Link>
              <Button variant="secondary" size="lg" onClick={scrollToServices}>
                Смотреть услуги
              </Button>
            </div>

            <div className="mt-12 grid grid-cols-3 gap-4 border-t border-subtle/80 pt-7 sm:gap-8">
              <div>
                <p className="text-base font-semibold tabular-nums text-primary sm:text-xl">
                  10:00 — 20:00
                </p>
                <p className="mt-1 text-xs text-secondary sm:text-sm">
                  Работаем ежедневно
                </p>
              </div>

              <div>
                <p className="text-base font-semibold tabular-nums text-primary sm:text-xl">
                  {formatCountRu(resolvedMastersCount, 'мастер', 'мастера', 'мастеров')}
                </p>
                <p className="mt-1 text-xs text-secondary sm:text-sm">
                  Опыт от 3 до 7 лет
                </p>
              </div>

              <div>
                <p className="inline-flex items-baseline gap-1.5 text-base font-semibold tabular-nums text-primary sm:text-xl">
                  <span>{resolvedRating}</span>
                  <span className="text-xs font-normal text-secondary sm:text-sm">
                    из 5
                  </span>
                </p>
                <p className="mt-1 text-xs text-secondary sm:text-sm">
                  Средняя оценка гостей
                </p>
              </div>
            </div>
          </Reveal>
        </div>

        <div className="lg:col-span-6">
          <Reveal delay={90}>
            <div className="group relative overflow-hidden rounded-3xl border border-subtle/80 bg-muted shadow-[0_12px_40px_rgba(29,29,31,0.08)]">
              <button
                type="button"
                onClick={() => setLightboxIndex(0)}
                aria-label="Открыть фотографию студии в полном размере"
                className="block w-full text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
              >
                <SafeImage
                  src={HERO_IMAGE_URL}
                  alt="Кожаное барбер-кресло в интерьере студии FORMA"
                  fallbackSubLabel="Малая Бронная, 18"
                  wrapperClassName="relative aspect-[4/5] w-full overflow-hidden bg-muted"
                  className="h-full w-full object-cover transition-transform duration-700 ease-out-expo group-hover:scale-[1.02]"
                />
              </button>

              <div className="pointer-events-none absolute inset-x-4 bottom-4 flex items-center justify-between gap-3 rounded-2xl border border-white/30 bg-surface/85 px-4 py-3 shadow-[0_8px_24px_rgba(29,29,31,0.12)] backdrop-blur-md">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-sm font-semibold tabular-nums text-primary">
                    <span className="inline-flex items-center gap-1.5">
                      <span
                        aria-hidden="true"
                        className="h-1.5 w-1.5 rounded-full bg-brand-warm"
                      />
                      {resolvedRating}
                    </span>
                    <span className="text-subtle" aria-hidden="true">
                      ·
                    </span>
                    <span className="truncate font-medium text-secondary">
                      {formatCountRu(resolvedMastersCount, 'мастер', 'мастера', 'мастеров')}
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-xs text-secondary">
                    Студия FORMA · Малая Бронная, 18
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setLightboxIndex(0)}
                  aria-label="Увеличить фото интерьера"
                  className="pointer-events-auto inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent text-surface transition-all duration-200 hover:bg-accent-hover active:scale-95"
                >
                  <Maximize2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
      </div>

      <GalleryLightbox
        items={HERO_LIGHTBOX_ITEMS}
        activeIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onChangeIndex={setLightboxIndex}
      />
    </section>
  );
}