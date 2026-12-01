import { useEffect } from 'react';
import { BrowserRouter, Link, Route, Routes, useLocation } from 'react-router-dom';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { ClientLayout } from './components/layout/ClientLayout';
import { Button, Card } from './components/ui';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { BarberDashboardPage } from './pages/BarberDashboardPage';
import { BookingPage } from './pages/BookingPage';
import { ClientAuthPage } from './pages/ClientAuthPage';
import { HomePage } from './pages/HomePage';
import { ProfilePage } from './pages/ProfilePage';
import { StaffLoginPage } from './pages/StaffLoginPage';

function ScrollManager() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (!hash) {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [pathname, hash]);

  return null;
}

function NotFoundPage() {
  return (
    <ClientLayout>
      <div className="mx-auto flex max-w-md px-4 py-20">
        <Card padding="lg" className="w-full text-center">
          <p className="text-xs font-medium text-secondary">Ошибка 404</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-[-0.02em] text-primary">
            Страница не найдена
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-secondary">
            Возможно, ссылка устарела или адрес введён с ошибкой.
          </p>
          <div className="mt-6">
            <Link to="/">
              <Button fullWidth>Вернуться на главную</Button>
            </Link>
          </div>
        </Card>
      </div>
    </ClientLayout>
  );
}

export function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <ScrollManager />
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/booking" element={<BookingPage />} />
            <Route path="/login" element={<ClientAuthPage initialMode="login" />} />
            <Route
              path="/register"
              element={<ClientAuthPage initialMode="register" />}
            />
            <Route path="/staff/login" element={<StaffLoginPage />} />

            <Route
              path="/profile"
              element={
                <ProtectedRoute allowedRoles={['CLIENT', 'ADMIN', 'BARBER']}>
                  <ProfilePage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/*"
              element={
                <ProtectedRoute allowedRoles={['ADMIN']}>
                  <AdminDashboardPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/barber/*"
              element={
                <ProtectedRoute allowedRoles={['BARBER']}>
                  <BarberDashboardPage />
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
}

export default App;
