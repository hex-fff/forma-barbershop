import { ArrowLeft, ChevronDown, ChevronUp, Eye, EyeOff } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import {
  Button,
  Input,
  PhoneInput,
  SafeImage,
  Spinner,
  isPhoneComplete,
} from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ApiError } from '../lib/api';

const STAFF_HERO_IMAGE =
  'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=1400&q=80';

const DEMO_ACCOUNTS = [
  {
    roleLabel: 'Администратор',
    name: 'Алексей (Администратор)',
    phone: '+7 (999) 000-00-01',
    password: 'admin123',
  },
  {
    roleLabel: 'Барбер',
    name: 'Дмитрий Соколов',
    phone: '+7 (999) 000-00-02',
    password: 'barber123',
  },
];

export function StaffLoginPage() {
  const { user, isLoading: isAuthLoading, login, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [showDemo, setShowDemo] = useState(false);

  if (isAuthLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-main">
        <Spinner size="lg" className="text-primary" />
      </div>
    );
  }

  if (user?.role === 'ADMIN') {
    return <Navigate to="/admin" replace />;
  }

  if (user?.role === 'BARBER') {
    return <Navigate to="/barber" replace />;
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const errors: Record<string, string> = {};
    if (!isPhoneComplete(phone)) {
      errors.phone = 'Введите полный номер телефона в формате +7 (999) 000-00-00';
    }
    if (!password) {
      errors.password = 'Введите пароль';
    }

    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    try {
      const authenticatedUser = await login(phone, password);

      if (authenticatedUser.role === 'CLIENT') {
        logout();
        setFormError('Этот вход предназначен только для сотрудников салона');
        return;
      }

      toast.success(`Вход выполнен: ${authenticatedUser.name}`);

      if (authenticatedUser.role === 'ADMIN') {
        navigate('/admin', { replace: true });
        return;
      }

      if (authenticatedUser.role === 'BARBER') {
        navigate('/barber', { replace: true });
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setFormError(err.message);
      } else {
        setFormError('Не удалось выполнить вход. Попробуйте снова');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const applyDemoCredentials = (demoPhone: string, demoPassword: string) => {
    setPhone(demoPhone);
    setPassword(demoPassword);
    setFormError(null);
    setFieldErrors({});
  };

  return (
    <div className="grid min-h-screen bg-main lg:grid-cols-2">
      <div className="relative hidden overflow-hidden border-r border-subtle/80 lg:flex lg:flex-col lg:justify-between">
        <SafeImage
          src={STAFF_HERO_IMAGE}
          alt="Рабочее пространство мастеров FORMA"
          wrapperClassName="absolute inset-0 bg-muted"
          className="h-full w-full object-cover"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/30 to-black/35"
        />

        <div className="relative z-10 p-10">
          <Link
            to="/"
            className="inline-flex items-center gap-3 text-white transition-opacity hover:opacity-80"
          >
            <span className="text-lg font-semibold tracking-[0.22em]">
              FORMA
            </span>
            <span className="h-4 w-px bg-white/35" aria-hidden="true" />
            <span className="text-xs font-medium text-white/85">
              Для команды
            </span>
          </Link>
        </div>

        <div className="relative z-10 p-10 text-white">
          <p className="text-xs font-medium text-white/75">
            Внутреннее пространство
          </p>
          <h2 className="mt-3 max-w-md text-4xl font-semibold leading-[1.08] tracking-[-0.03em]">
            Панель управления
            <br />
            студией FORMA
          </h2>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-white/80">
            Расписание смен, загрузка кресел, управление услугами и визитами
            гостей в одном месте.
          </p>
        </div>
      </div>

      <div className="flex flex-col justify-between px-4 py-8 sm:px-8 lg:px-12">
        <div className="mx-auto flex w-full max-w-[420px] items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-secondary transition-colors hover:text-primary"
          >
            <ArrowLeft className="h-4 w-4" />
            На главную
          </Link>
          <Link
            to="/"
            className="text-base font-semibold tracking-[0.22em] text-primary lg:hidden"
          >
            FORMA
          </Link>
        </div>

        <div className="mx-auto my-8 w-full max-w-[420px]">
          <div className="rounded-3xl border border-subtle/80 bg-surface p-7 shadow-[0_4px_32px_rgba(29,29,31,0.05)] sm:p-8">
            <p className="text-xs font-medium text-secondary">
              Служебный доступ
            </p>
            <h1 className="mt-1.5 text-2xl font-semibold tracking-[-0.025em] text-primary">
              Вход для сотрудников
            </h1>
            <p className="mt-1 text-sm text-secondary">
              Рабочий кабинет администратора и мастера
            </p>

            {formError && (
              <div
                role="alert"
                className="mt-5 rounded-xl border border-status-danger-text/20 bg-status-danger-bg px-4 py-3 text-sm text-status-danger-text"
              >
                {formError}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
              <PhoneInput
                label="Рабочий телефон"
                value={phone}
                onChange={setPhone}
                error={fieldErrors.phone}
              />

              <Input
                label="Пароль"
                type={showPassword ? 'text' : 'password'}
                placeholder="Введите пароль"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                error={fieldErrors.password}
                rightElement={
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Скрыть пароль' : 'Показать пароль'}
                    className="text-secondary transition-colors hover:text-primary"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                }
              />

              <Button type="submit" fullWidth size="lg" isLoading={submitting}>
                Войти в панель
              </Button>
            </form>

            <div className="mt-6 border-t border-subtle/80 pt-4 text-center">
              <Link
                to="/login"
                className="text-xs font-medium text-secondary transition-colors hover:text-primary"
              >
                Вход для гостей →
              </Link>
            </div>
          </div>

          <div className="mt-3">
            <button
              type="button"
              onClick={() => setShowDemo((prev) => !prev)}
              className="flex w-full items-center justify-between rounded-2xl border border-subtle/80 bg-surface px-4 py-3 text-xs font-medium text-secondary transition-colors hover:border-strong hover:text-primary"
            >
              <span>
                Тестовые доступы —{' '}
                {showDemo ? 'скрыть' : 'показать данные'}
              </span>
              {showDemo ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </button>

            {showDemo && (
              <div className="animate-fade-in mt-2 space-y-2 rounded-2xl border border-subtle/80 bg-surface p-3 shadow-sm">
                {DEMO_ACCOUNTS.map((account) => (
                  <div
                    key={account.phone}
                    className="flex items-center justify-between gap-3 rounded-xl bg-main px-3.5 py-2.5"
                  >
                    <div className="min-w-0 text-xs">
                      <p className="font-semibold text-primary">
                        {account.roleLabel}: {account.name}
                      </p>
                      <p className="mt-0.5 tabular-nums text-secondary">
                        {account.phone} · {account.password}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() =>
                        applyDemoCredentials(account.phone, account.password)
                      }
                    >
                      Подставить
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="mx-auto w-full max-w-[420px] text-center text-xs text-secondary">
          FORMA · Доступ для администраторов и мастеров
        </div>
      </div>
    </div>
  );
}
