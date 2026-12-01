import { ArrowLeft, Eye, EyeOff } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import {
  Button,
  Input,
  PhoneInput,
  SafeImage,
  SegmentedControl,
  Spinner,
  isPhoneComplete,
} from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ApiError } from '../lib/api';

interface ClientAuthPageProps {
  initialMode?: 'login' | 'register';
}

interface LocationState {
  from?: {
    pathname: string;
    search?: string;
  };
}

const AUTH_HERO_IMAGE =
  'https://images.pexels.com/photos/3993307/pexels-photo-3993307.jpeg?auto=compress&cs=tinysrgb&w=1400';

export function ClientAuthPage({ initialMode = 'login' }: ClientAuthPageProps) {
  const { user, isLoading: isAuthLoading, login, register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const mode: 'login' | 'register' =
    location.pathname === '/register' ? 'register' : initialMode;

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    setFormError(null);
    setFieldErrors({});
  }, [mode]);

  if (isAuthLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-main">
        <Spinner size="lg" className="text-primary" />
      </div>
    );
  }

  const fromLocation = (location.state as LocationState | null)?.from;
  const fromPath = fromLocation
    ? `${fromLocation.pathname}${fromLocation.search ?? ''}`
    : null;

  if (user) {
    const fallback =
      user.role === 'ADMIN'
        ? '/admin'
        : user.role === 'BARBER'
          ? '/barber'
          : '/profile';
    return <Navigate to={fromPath || fallback} replace />;
  }

  const switchMode = (nextMode: 'login' | 'register') => {
    if (nextMode === mode) return;
    navigate(nextMode === 'register' ? '/register' : '/login', {
      state: location.state,
      replace: true,
    });
  };

  const validate = (): boolean => {
    const errors: Record<string, string> = {};

    if (mode === 'register' && name.trim().length < 2) {
      errors.name = 'Имя должно содержать не менее 2 символов';
    }

    if (!isPhoneComplete(phone)) {
      errors.phone = 'Введите полный номер телефона в формате +7 (999) 000-00-00';
    }

    if (mode === 'register') {
      if (password.length < 6) {
        errors.password = 'Пароль должен содержать не менее 6 символов';
      }
    } else if (!password) {
      errors.password = 'Введите пароль';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!validate()) return;

    setSubmitting(true);
    try {
      const authenticatedUser =
        mode === 'register'
          ? await register(name.trim(), phone, password)
          : await login(phone, password);

      toast.success(
        mode === 'register'
          ? `Добро пожаловать, ${authenticatedUser.name}`
          : `Рады видеть вас, ${authenticatedUser.name}`
      );

      const defaultDestination =
        authenticatedUser.role === 'ADMIN'
          ? '/admin'
          : authenticatedUser.role === 'BARBER'
            ? '/barber'
            : '/profile';

      navigate(fromPath || defaultDestination, { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        setFormError(err.message);
        if (err.errors) {
          const nextFieldErrors: Record<string, string> = {};
          for (const [key, messages] of Object.entries(err.errors)) {
            if (messages[0]) nextFieldErrors[key] = messages[0];
          }
          setFieldErrors(nextFieldErrors);
        }
      } else {
        setFormError('Не удалось выполнить запрос. Попробуйте еще раз');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid min-h-screen bg-main lg:grid-cols-2">
      <div className="relative hidden overflow-hidden border-r border-subtle/80 lg:flex lg:flex-col lg:justify-between">
        <SafeImage
          src={AUTH_HERO_IMAGE}
          alt="Интерьер барбершопа FORMA"
          wrapperClassName="absolute inset-0 bg-muted"
          className="h-full w-full object-cover"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-black/35"
        />

        <div className="relative z-10 flex items-center justify-between p-10">
          <Link
            to="/"
            className="flex items-center gap-3 text-white transition-opacity hover:opacity-80"
          >
            <span className="text-lg font-semibold tracking-[0.22em]">
              FORMA
            </span>
            <span className="h-4 w-px bg-white/35" aria-hidden="true" />
            <span className="text-xs font-medium text-white/85">
              Студия стрижки
            </span>
          </Link>
        </div>

        <div className="relative z-10 p-10 text-white">
          <p className="text-xs font-medium text-white/80">
            Москва · Малая Бронная, 18
          </p>
          <h2 className="mt-3 max-w-md text-4xl font-semibold leading-[1.08] tracking-[-0.03em]">
            Стрижка, которая
            <br />
            ощущается вашей.
          </h2>
          <p className="mt-3 text-sm tabular-nums text-white/80">
            Открыты ежедневно с 10:00 до 20:00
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
            <div className="mb-6">
              <SegmentedControl
                value={mode}
                onChange={switchMode}
                fullWidth
                ariaLabel="Режим авторизации"
                options={[
                  { value: 'login', label: 'Вход' },
                  { value: 'register', label: 'Регистрация' },
                ]}
              />
            </div>

            <div className="mb-6">
              <h1 className="text-2xl font-semibold tracking-[-0.025em] text-primary">
                {mode === 'login' ? 'С возвращением' : 'Создать профиль'}
              </h1>
              <p className="mt-1 text-sm text-secondary">
                {mode === 'login'
                  ? 'Ваши предстоящие визиты, история и отзывы всегда под рукой'
                  : 'Это займёт меньше минуты — и управлять записями станет проще'}
              </p>
            </div>

            {formError && (
              <div
                role="alert"
                className="mb-5 rounded-xl border border-status-danger-text/20 bg-status-danger-bg px-4 py-3 text-sm text-status-danger-text"
              >
                {formError}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              {mode === 'register' && (
                <Input
                  label="Как к вам обращаться"
                  placeholder="Иван Петров"
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  error={fieldErrors.name}
                />
              )}

              <PhoneInput
                label="Номер телефона"
                value={phone}
                onChange={setPhone}
                error={fieldErrors.phone}
              />

              <Input
                label="Пароль"
                type={showPassword ? 'text' : 'password'}
                placeholder={
                  mode === 'register' ? 'Не менее 6 символов' : 'Введите пароль'
                }
                autoComplete={
                  mode === 'register' ? 'new-password' : 'current-password'
                }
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

              <Button
                type="submit"
                fullWidth
                size="lg"
                isLoading={submitting}
                className="mt-2"
              >
                {mode === 'login' ? 'Войти' : 'Зарегистрироваться'}
              </Button>
            </form>

            <div className="mt-6 border-t border-subtle/80 pt-4 text-center">
              <Link
                to="/staff/login"
                className="text-xs font-medium text-secondary transition-colors hover:text-primary"
              >
                Вход для сотрудников →
              </Link>
            </div>
          </div>
        </div>

        <div className="mx-auto w-full max-w-[420px] text-center text-xs tabular-nums text-secondary">
          FORMA · Москва, Малая Бронная, 18 · 10:00 — 20:00
        </div>
      </div>
    </div>
  );
}
