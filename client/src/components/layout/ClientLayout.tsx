import { LogOut, Menu, Scissors, ShieldCheck, User as UserIcon, X } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../ui';

interface ClientLayoutProps {
  children: ReactNode;
}

const NAV_LINKS = [
  { id: 'services', label: 'Услуги', href: '/#services' },
  { id: 'team', label: 'Мастера', href: '/#team' },
  { id: 'gallery', label: 'Галерея', href: '/#gallery' },
];

export function ClientLayout({ children }: ClientLayoutProps) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState<string | null>(null);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY >= 20);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (location.pathname !== '/') {
      setActiveSection(null);
      return;
    }

    const updateActiveFromScroll = () => {
      const anchorOffset = 140;
      let current: string | null = null;
      for (const item of NAV_LINKS) {
        const el = document.getElementById(item.id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= anchorOffset) {
          current = item.id;
        }
      }
      setActiveSection(current);
    };

    updateActiveFromScroll();
    window.addEventListener('scroll', updateActiveFromScroll, { passive: true });
    return () => window.removeEventListener('scroll', updateActiveFromScroll);
  }, [location.pathname]);

  const displayUserName = user
    ? user.name.replace(/\s*\([^)]*\)/g, '').trim() || user.name
    : '';

  const handleLogout = () => {
    logout();
    setMobileMenuOpen(false);
    if (location.pathname === '/profile') {
      navigate('/');
    }
  };

  const handleLogoClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    setMobileMenuOpen(false);
    if (location.pathname === '/') {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      if (location.hash) {
        navigate('/', { replace: true });
      }
    }
  };

  const handleAnchorClick = (href: string) => {
    setMobileMenuOpen(false);
    if (location.pathname === '/' && href.startsWith('/#')) {
      const targetId = href.slice(2);
      const el = document.getElementById(targetId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        window.history.replaceState(null, '', href);
        return;
      }
    }
    navigate(href);
  };

  return (
    <div className="flex min-h-screen flex-col bg-main text-primary">
      <header
        className={`sticky top-0 z-40 transition-all duration-300 ease-out-expo ${
          scrolled || mobileMenuOpen
            ? 'border-b border-subtle/80 bg-main/85 shadow-[0_2px_20px_rgba(29,29,31,0.04)] backdrop-blur-xl'
            : 'border-b border-transparent bg-main/60 backdrop-blur-md'
        }`}
      >
        <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between gap-4 px-4 sm:h-20 sm:px-6 lg:px-10 xl:px-12">
          <div className="flex items-center gap-3">
            <Link
              to="/"
              onClick={handleLogoClick}
              className="text-lg font-semibold tracking-[0.22em] text-primary transition-opacity hover:opacity-70"
            >
              FORMA
            </Link>
            <span
              aria-hidden="true"
              className="hidden h-4 w-px bg-subtle sm:inline-block"
            />
            <span className="hidden text-xs font-medium text-secondary sm:inline-block">
              Студия стрижки
            </span>
          </div>

          <nav
            className="hidden items-center gap-8 md:flex"
            aria-label="Основная навигация"
          >
            {NAV_LINKS.map((item) => {
              const isCurrent = activeSection === item.id;
              return (
                <button
                  key={item.href}
                  type="button"
                  onClick={() => handleAnchorClick(item.href)}
                  className={`relative py-1 text-sm font-medium transition-colors duration-200 ${
                    isCurrent
                      ? 'text-primary'
                      : 'text-secondary hover:text-primary'
                  }`}
                >
                  {item.label}
                  <span
                    aria-hidden="true"
                    className={`absolute inset-x-0 -bottom-0.5 h-[1.5px] rounded-full bg-primary transition-all duration-200 ease-out-expo ${
                      isCurrent ? 'scale-x-100 opacity-100' : 'scale-x-0 opacity-0'
                    }`}
                  />
                </button>
              );
            })}
          </nav>

          <div className="hidden items-center gap-2.5 md:flex">
            {user?.role === 'ADMIN' && (
              <Link
                to="/admin"
                className="inline-flex items-center gap-1.5 rounded-full border border-subtle bg-surface px-3.5 py-2 text-xs font-medium text-primary transition-all duration-300 ease-out-expo hover:border-strong hover:bg-muted/60 active:scale-[0.98]"
              >
                <ShieldCheck className="h-3.5 w-3.5 text-secondary" />
                Панель
              </Link>
            )}

            {user?.role === 'BARBER' && (
              <Link
                to="/barber"
                className="inline-flex items-center gap-1.5 rounded-full border border-subtle bg-surface px-3.5 py-2 text-xs font-medium text-primary transition-all duration-300 ease-out-expo hover:border-strong hover:bg-muted/60 active:scale-[0.98]"
              >
                <Scissors className="h-3.5 w-3.5 text-secondary" />
                Смена
              </Link>
            )}

            <Link to="/booking">
              <Button size="sm">Записаться</Button>
            </Link>

            {user ? (
              <div className="ml-1 flex items-center gap-1 border-l border-subtle/80 pl-3">
                <Link
                  to="/profile"
                  className="inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-medium text-primary transition-colors duration-300 ease-out-expo hover:bg-muted/80"
                  title={user.name}
                >
                  <UserIcon className="h-4 w-4 shrink-0 text-secondary" />
                  <span className="max-w-[180px] truncate">{displayUserName}</span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  title="Выйти"
                  aria-label="Выйти"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full text-secondary transition-colors hover:bg-muted/80 hover:text-primary"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <Link to="/login">
                <Button variant="secondary" size="sm">
                  Войти
                </Button>
              </Link>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Закрыть меню' : 'Открыть меню'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-subtle bg-surface text-primary transition-transform active:scale-95 md:hidden"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="animate-fade-in border-t border-subtle/80 bg-surface/95 px-4 py-5 backdrop-blur-xl md:hidden">
            <div className="flex flex-col gap-1">
              {NAV_LINKS.map((item) => (
                <button
                  key={item.href}
                  type="button"
                  onClick={() => handleAnchorClick(item.href)}
                  className="rounded-xl px-3.5 py-2.5 text-left text-sm font-medium text-primary transition-colors hover:bg-muted/70"
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="mt-4 flex flex-col gap-2.5 border-t border-subtle/80 pt-4">
              <Link to="/booking" onClick={() => setMobileMenuOpen(false)}>
                <Button fullWidth>Записаться онлайн</Button>
              </Link>

              {user ? (
                <>
                  <Link to="/profile" onClick={() => setMobileMenuOpen(false)}>
                    <Button variant="secondary" fullWidth>
                      Личный кабинет ({displayUserName})
                    </Button>
                  </Link>
                  {user.role === 'ADMIN' && (
                    <Link to="/admin" onClick={() => setMobileMenuOpen(false)}>
                      <Button variant="secondary" fullWidth>
                        Админ-панель
                      </Button>
                    </Link>
                  )}
                  {user.role === 'BARBER' && (
                    <Link to="/barber" onClick={() => setMobileMenuOpen(false)}>
                      <Button variant="secondary" fullWidth>
                        Кабинет мастера
                      </Button>
                    </Link>
                  )}
                  <Button variant="ghost" fullWidth onClick={handleLogout}>
                    Выйти
                  </Button>
                </>
              ) : (
                <Link to="/login" onClick={() => setMobileMenuOpen(false)}>
                  <Button variant="secondary" fullWidth>
                    Войти в кабинет
                  </Button>
                </Link>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-subtle/80 bg-surface">
        <div className="mx-auto max-w-[1400px] px-4 py-12 sm:px-6 lg:px-10 lg:py-16 xl:px-12">
          <div className="grid gap-10 md:grid-cols-12">
            <div className="space-y-4 md:col-span-5">
              <div className="flex items-center gap-3">
                <span className="text-base font-semibold tracking-[0.22em] text-primary">
                  FORMA
                </span>
                <span className="h-3.5 w-px bg-subtle" aria-hidden="true" />
                <span className="text-xs font-medium text-secondary">
                  Студия стрижки
                </span>
              </div>
              <p className="max-w-sm text-sm leading-relaxed text-secondary">
                Светлое пространство в центре Москвы, где не торопятся, слышат с
                полуслова и создают форму, которая легко держится неделями.
              </p>
            </div>

            <div className="space-y-3 md:col-span-4">
              <p className="text-xs font-semibold text-primary">
                Контакты и часы работы
              </p>
              <div className="space-y-1.5 text-sm text-secondary">
                <p className="text-primary">Москва, Малая Бронная, 18</p>
                <p className="tabular-nums">Ежедневно с 10:00 до 20:00</p>
                <p className="tabular-nums text-primary">+7 (495) 000-18-18</p>
              </div>
            </div>

            <div className="space-y-3 md:col-span-3">
              <p className="text-xs font-semibold text-primary">Навигация</p>
              <ul className="space-y-2 text-sm">
                <li>
                  <button
                    type="button"
                    onClick={() => handleAnchorClick('/#services')}
                    className="text-secondary transition-colors hover:text-primary"
                  >
                    Услуги и цены
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => handleAnchorClick('/#team')}
                    className="text-secondary transition-colors hover:text-primary"
                  >
                    Мастера
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => handleAnchorClick('/#gallery')}
                    className="text-secondary transition-colors hover:text-primary"
                  >
                    Галерея
                  </button>
                </li>
                <li>
                  <Link
                    to="/booking"
                    className="text-secondary transition-colors hover:text-primary"
                  >
                    Онлайн-запись
                  </Link>
                </li>
                <li>
                  <Link
                    to="/staff/login"
                    className="text-secondary transition-colors hover:text-primary"
                  >
                    Вход для сотрудников
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-10 flex flex-col items-start justify-between gap-2 border-t border-subtle/80 pt-6 text-xs text-secondary sm:flex-row sm:items-center">
            <span>FORMA · 2026</span>
            <span>Москва · Малая Бронная, 18</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
