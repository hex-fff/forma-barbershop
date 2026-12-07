import {
  CalendarDays,
  ExternalLink,
  LogOut,
  Menu,
  Scissors,
  Users,
  X,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { formatPhoneDisplay } from '../../lib/format';

interface AdminLayoutProps {
  children: ReactNode;
}

const ADMIN_NAV = [
  {
    to: '/admin',
    label: 'Расписание',
    icon: CalendarDays,
    end: true,
  },
  {
    to: '/admin/services',
    label: 'Услуги и цены',
    icon: Scissors,
    end: false,
  },
  {
    to: '/admin/team',
    label: 'Команда и графики',
    icon: Users,
    end: false,
  },
];

export function AdminLayout({ children }: AdminLayoutProps) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/staff/login');
  };

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col justify-between p-4">
      <div>
        <div className="flex items-center justify-between border-b border-subtle/80 px-2 pb-5 pt-1">
          <Link to="/admin" className="flex items-center gap-2.5">
            <span className="text-base font-semibold tracking-[0.22em] text-primary">
              FORMA
            </span>
            <span className="h-3.5 w-px bg-subtle" aria-hidden="true" />
            <span className="text-xs font-medium text-secondary">
              Управление
            </span>
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Закрыть меню"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full text-secondary hover:bg-muted lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="mt-5 space-y-1.5" aria-label="Меню администратора">
          {ADMIN_NAV.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all duration-200 ${
                    isActive
                      ? 'bg-accent text-surface shadow-sm'
                      : 'text-secondary hover:bg-muted/80 hover:text-primary'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="space-y-3 border-t border-subtle/80 pt-4">
        {user && (
          <div className="px-2">
            <p className="truncate text-sm font-semibold text-primary">
              {user.name}
            </p>
            <p className="mt-0.5 text-xs tabular-nums text-secondary">
              {formatPhoneDisplay(user.phone)}
            </p>
          </div>
        )}

        <div className="space-y-1">
          <Link
            to="/"
            className="flex items-center gap-2.5 rounded-xl px-3.5 py-2 text-sm font-medium text-secondary transition-colors hover:bg-muted/80 hover:text-primary"
          >
            <ExternalLink className="h-4 w-4" />
            <span>На сайт</span>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2 text-left text-sm font-medium text-secondary transition-colors hover:bg-status-danger-bg hover:text-status-danger-text"
          >
            <LogOut className="h-4 w-4" />
            <span>Выйти</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-main text-primary">
      <aside className="hidden w-64 shrink-0 border-r border-subtle/80 bg-surface lg:block">
        <div className="sticky top-0 h-screen">{renderSidebarContent()}</div>
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-primary/35 backdrop-blur-md"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 h-full w-72 border-r border-subtle/80 bg-surface shadow-xl">
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-subtle/80 bg-surface/85 px-4 backdrop-blur-xl lg:hidden">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            aria-label="Открыть навигацию"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-subtle text-primary"
          >
            <Menu className="h-4 w-4" />
          </button>
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold tracking-[0.22em] text-primary">
              FORMA
            </span>
            <span className="h-3 w-px bg-subtle" aria-hidden="true" />
            <span className="text-xs font-medium text-secondary">
              Управление
            </span>
          </div>
          <span className="w-9" />
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
