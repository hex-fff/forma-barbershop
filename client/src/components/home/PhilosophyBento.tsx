import { ArrowUpRight, CalendarCheck2, Coffee, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Reveal, SafeImage } from '../ui';

const PHILOSOPHY_PHOTO =
  'https://images.unsplash.com/photo-1599351431202-1e0f0137899a?auto=format&fit=crop&w=1100&q=80';

export function PhilosophyBento() {
  return (
    <section
      aria-label="Философия FORMA"
      className="border-t border-subtle/70 bg-muted/45 py-16 lg:py-24"
    >
      <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-10 xl:px-12">
        <Reveal>
          <div className="mb-8">
            <p className="text-sm font-medium text-brand-warm">Подход студии</p>
            <h2 className="mt-1.5 text-3xl font-semibold leading-[1.1] tracking-[-0.03em] text-primary sm:text-4xl">
              Философия FORMA
            </h2>
          </div>
        </Reveal>

        <div className="grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-12">
          <Reveal delay={0} className="md:col-span-7">
            <div className="group relative flex min-h-[290px] flex-col justify-end overflow-hidden rounded-3xl border border-subtle/80 bg-muted shadow-[0_2px_24px_rgba(29,29,31,0.04)] sm:min-h-[320px]">
              <SafeImage
                src={PHILOSOPHY_PHOTO}
                alt="Работа мастера с формой стрижки"
                wrapperClassName="absolute inset-0 bg-muted"
                className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/35 to-black/10"
              />
              <div className="relative z-10 p-7 text-white sm:p-8">
                <span className="inline-flex rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-white/90 backdrop-blur-md">
                  Персональный подбор
                </span>
                <h3 className="mt-3 text-2xl font-semibold tracking-[-0.02em] sm:text-3xl">
                  Форма, а не шаблон
                </h3>
                <p className="mt-2 max-w-lg text-sm leading-relaxed text-white/85 sm:text-base">
                  Каждый визит начинается с живого разговора о росте волос,
                  структуре и том, сколько времени вы готовы тратить утром на
                  укладку.
                </p>
              </div>
            </div>
          </Reveal>

          <Reveal delay={80} className="md:col-span-5">
            <div className="flex h-full min-h-[240px] flex-col justify-between rounded-3xl border border-subtle/80 bg-surface p-7 shadow-[0_2px_24px_rgba(29,29,31,0.04)] sm:p-8">
              <div className="flex items-center justify-between gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-muted text-primary">
                  <Coffee className="h-5 w-5" />
                </div>
                <span className="text-xs font-medium text-secondary">
                  Кофе и дневной свет
                </span>
              </div>
              <div className="mt-6">
                <h3 className="text-xl font-semibold tracking-[-0.02em] text-primary sm:text-2xl">
                  Спокойный ритм
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-secondary sm:text-base">
                  Отдельный кофе-бар, натуральный свет, никаких громких битов и
                  спешки в кресле. Время закладывается с запасом.
                </p>
              </div>
            </div>
          </Reveal>

          <Reveal delay={120} className="md:col-span-5">
            <div className="flex h-full min-h-[240px] flex-col justify-between rounded-3xl border border-subtle/70 bg-muted/80 p-7 sm:p-8">
              <div className="flex items-center justify-between gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-surface text-primary shadow-sm">
                  <CalendarCheck2 className="h-5 w-5" />
                </div>
                <span className="text-xs font-medium tabular-nums text-secondary">
                  40 сек
                </span>
              </div>
              <div className="mt-6">
                <h3 className="text-xl font-semibold tracking-[-0.02em] text-primary sm:text-2xl">
                  Честный прайс и запись за 40 секунд
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-secondary sm:text-base">
                  Вы заранее видите точную длительность, свободные окна и
                  стоимость, а перенести или отменить визит можно в два клика без
                  звонков.
                </p>
              </div>
            </div>
          </Reveal>

          <Reveal delay={180} className="md:col-span-7">
            <div className="flex h-full min-h-[240px] flex-col justify-between rounded-3xl bg-accent p-7 text-surface shadow-[0_12px_36px_rgba(29,29,31,0.12)] sm:p-8">
              <div className="flex items-center justify-between gap-4">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10 text-surface">
                  <Sparkles className="h-5 w-5" />
                </div>
                <Link
                  to="/booking"
                  className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-4 py-2 text-xs font-medium text-surface transition-colors hover:bg-white/20"
                >
                  Выбрать время
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              <div className="mt-6">
                <h3 className="text-2xl font-semibold tracking-[-0.02em] sm:text-3xl">
                  Инструмент и ритуал
                </h3>
                <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-surface/80 sm:text-base">
                  Горячее полотенце, премиальный уход без навязчивых допродаж и
                  стерильность уровня клиники.
                </p>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
