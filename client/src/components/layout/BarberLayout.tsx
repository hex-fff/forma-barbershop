import { ExternalLink, LogOut, Scissors } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../ui';

interface BarberLayoutProps {
  children: ReactNode;
}

export function BarberLayout({ children }: BarberLayoutProps) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/staff/login');
  };

  return (
    <div className="flex min-h-screen flex-col bg-main text-primary">
      <header className="sticky top-0 z-40 border-b border-subtle/80 bg-surface/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <Link
              to="/barber"
              className="text-base font-semibold tracking-[0.22em] text-primary"
            >
              FORMA
            </Link>
            <span className="h-3.5 w-px bg-subtle" aria-hidden="true" />
            <span className="text-xs font-medium text-secondary">
              Кабинет мастера
            </span>
          </div>

          <div className="flex items-center gap-3">
            {user && (
              <div className="hidden items-center gap-2 text-sm sm:flex">
                <Scissors className="h-4 w-4 text-secondary" />
                <span className="font-medium text-primary">{user.name}</span>
              </div>
            )}

            <Link
              to="/"
              className="hidden items-center gap-1.5 rounded-full border border-subtle bg-surface px-3.5 py-1.5 text-xs font-medium text-secondary transition-colors hover:border-strong hover:text-primary sm:inline-flex"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              На сайт
            </Link>

            <Button variant="secondary" size="sm" onClick={handleLogout}>
              <span className="inline-flex items-center gap-1.5">
                <LogOut className="h-3.5 w-3.5" />
                Выйти
              </span>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        {children}
      </main>
    </div>
  );
}
