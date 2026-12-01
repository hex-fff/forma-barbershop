import type { ReactNode } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import type { Role } from '../../types';
import { Button, Card, Spinner } from '../ui';

interface ProtectedRouteProps {
  allowedRoles: Role[];
  children: ReactNode;
}

function getDefaultHomeForRole(role: Role): { path: string; label: string } {
  switch (role) {
    case 'ADMIN':
      return { path: '/admin', label: 'Перейти в панель администратора' };
    case 'BARBER':
      return { path: '/barber', label: 'Перейти в кабинет мастера' };
    case 'CLIENT':
    default:
      return { path: '/profile', label: 'Перейти в личный кабинет' };
  }
}

export function ProtectedRoute({ allowedRoles, children }: ProtectedRouteProps) {
  const { user, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-main text-secondary">
        <Spinner size="lg" className="text-primary" />
        <p className="text-xs font-medium">Проверка доступа...</p>
      </div>
    );
  }

  if (!user) {
    const isStaffOnly = allowedRoles.every(
      (role) => role === 'ADMIN' || role === 'BARBER'
    );
    return (
      <Navigate
        to={isStaffOnly ? '/staff/login' : '/login'}
        state={{ from: location }}
        replace
      />
    );
  }

  if (!allowedRoles.includes(user.role)) {
    const home = getDefaultHomeForRole(user.role);

    return (
      <div className="flex min-h-screen items-center justify-center bg-main px-4 py-12">
        <Card padding="lg" className="w-full max-w-md text-center">
          <p className="text-xs font-medium text-secondary">Ошибка 403</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-[-0.02em] text-primary">
            Доступ запрещён
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-secondary">
            У вашей учетной записи недостаточно прав для просмотра этого
            раздела.
          </p>
          <div className="mt-6 flex flex-col gap-2.5">
            <Link to={home.path}>
              <Button fullWidth>{home.label}</Button>
            </Link>
            <Link to="/">
              <Button variant="secondary" fullWidth>
                Вернуться на главную
              </Button>
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  return <>{children}</>;
}
