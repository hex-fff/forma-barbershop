import { ArrowUpRight } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { BarberProfileModal } from '../components/home/BarberProfileModal';
import { GallerySection } from '../components/home/GallerySection';
import { HeroSection } from '../components/home/HeroSection';
import { PhilosophyBento } from '../components/home/PhilosophyBento';
import { ServicesSection } from '../components/home/ServicesSection';
import { TeamSection } from '../components/home/TeamSection';
import { ClientLayout } from '../components/layout/ClientLayout';
import { Reveal } from '../components/ui';
import { apiFetch } from '../lib/api';
import type { Barber, GalleryItem, Service } from '../types';

export function HomePage() {
  const { hash } = useLocation();

  const [services, setServices] = useState<Service[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [servicesLoading, setServicesLoading] = useState(true);
  const [servicesError, setServicesError] = useState<string | null>(null);

  const [barbers, setBarbers] = useState<Barber[]>([]);
  const [barbersLoading, setBarbersLoading] = useState(true);
  const [barbersError, setBarbersError] = useState<string | null>(null);

  const [gallery, setGallery] = useState<GalleryItem[]>([]);
  const [galleryLoading, setGalleryLoading] = useState(true);
  const [galleryError, setGalleryError] = useState<string | null>(null);

  const [selectedBarber, setSelectedBarber] = useState<Barber | null>(null);

  const loadServices = useCallback(async () => {
    setServicesLoading(true);
    setServicesError(null);
    try {
      const res = await apiFetch<{ services: Service[]; categories: string[] }>(
        '/api/services',
        { skipAuthEvent: true }
      );
      setServices(res.services);
      setCategories(res.categories);
    } catch (err) {
      setServicesError(
        err instanceof Error ? err.message : 'Не удалось загрузить прайс-лист'
      );
    } finally {
      setServicesLoading(false);
    }
  }, []);

  const loadBarbers = useCallback(async () => {
    setBarbersLoading(true);
    setBarbersError(null);
    try {
      const res = await apiFetch<{ barbers: Barber[] }>('/api/barbers', {
        skipAuthEvent: true,
      });
      setBarbers(res.barbers);
    } catch (err) {
      setBarbersError(
        err instanceof Error ? err.message : 'Не удалось загрузить команду'
      );
    } finally {
      setBarbersLoading(false);
    }
  }, []);

  const loadGallery = useCallback(async () => {
    setGalleryLoading(true);
    setGalleryError(null);
    try {
      const res = await apiFetch<{ items: GalleryItem[] }>('/api/gallery', {
        skipAuthEvent: true,
      });
      setGallery(res.items);
    } catch (err) {
      setGalleryError(
        err instanceof Error ? err.message : 'Не удалось загрузить галерею'
      );
    } finally {
      setGalleryLoading(false);
    }
  }, []);

  useEffect(() => {
    void Promise.all([loadServices(), loadBarbers(), loadGallery()]);
  }, [loadServices, loadBarbers, loadGallery]);

  useEffect(() => {
    if (!hash) return;
    const id = hash.slice(1);
    const timer = window.setTimeout(() => {
      const el = document.getElementById(id);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 60);
    return () => window.clearTimeout(timer);
  }, [hash]);

  const averageRating = useMemo(() => {
    const rated = barbers.filter((b) => b.rating !== null);
    if (rated.length === 0) return null;
    const sum = rated.reduce((acc, b) => acc + (b.rating ?? 0), 0);
    return Math.round((sum / rated.length) * 10) / 10;
  }, [barbers]);

  return (
    <ClientLayout>
      <HeroSection
        barberCount={barbers.length > 0 ? barbers.length : null}
        averageRating={averageRating}
        firstServiceId={services[0]?.id ?? null}
      />

      <PhilosophyBento />

      <ServicesSection
        services={services}
        categories={categories}
        isLoading={servicesLoading}
        error={servicesError}
        onRetry={() => void loadServices()}
      />

      <TeamSection
        barbers={barbers}
        isLoading={barbersLoading}
        error={barbersError}
        onRetry={() => void loadBarbers()}
        onSelectBarber={(barber) => setSelectedBarber(barber)}
      />

      <GallerySection
        items={gallery}
        isLoading={galleryLoading}
        error={galleryError}
        onRetry={() => void loadGallery()}
      />

      <section className="bg-main py-16 lg:py-24">
        <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-10 xl:px-12">
          <Reveal>
            <div className="rounded-3xl border border-subtle/80 bg-surface px-6 py-12 text-primary shadow-[0_12px_40px_rgba(29,29,31,0.06)] sm:px-12 sm:py-16">
              <div className="flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
                <div className="max-w-2xl">
                  <p className="text-sm font-medium text-brand-warm">
                    Онлайн-запись · Ежедневно с 10:00 до 20:00
                  </p>
                  <h2 className="mt-3 text-3xl font-semibold leading-[1.08] tracking-[-0.03em] text-primary sm:text-4xl lg:text-[42px]">
                    Выберите время, которое подходит именно вам
                  </h2>
                  <p className="mt-3 text-sm leading-relaxed text-secondary sm:text-base">
                    Соберите свой визит за пару шагов — без звонков и ожидания, с
                    мгновенным подтверждением и добавлением в календарь.
                  </p>
                </div>

                <Link
                  to="/booking"
                  className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-accent px-7 text-sm font-semibold text-surface shadow-[0_6px_20px_rgba(29,29,31,0.14)] transition-all duration-300 ease-out-expo hover:bg-accent-hover active:scale-[0.98]"
                >
                  Записаться онлайн
                  <ArrowUpRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <BarberProfileModal
        barberId={selectedBarber?.id ?? null}
        initialBarber={selectedBarber}
        onClose={() => setSelectedBarber(null)}
      />
    </ClientLayout>
  );
}
