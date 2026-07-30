'use client';
import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';
import { useAuth } from '../../../context/AuthContext';
import toast from 'react-hot-toast';
import { Eye, EyeOff, Leaf, Loader, LockKeyhole, Mail } from 'lucide-react';

const copy = {
  en: {
    title: 'Seller and admin sign in',
    subtitle: 'Access your seller account or administration area with your email and password',
    failed: 'Login failed',
    rateLimited: 'Too many failed sign-in attempts. Please wait 15 minutes and try again.',
    hidePassword: 'Hide password',
    showPassword: 'Show password',
    signingIn: 'Signing in...',
    question: 'Want to advertise farm products?',
    create: 'Create a seller account',
  },
  az: {
    rateLimited: 'Həddindən artıq uğursuz giriş cəhdi oldu. 15 dəqiqə gözləyib yenidən cəhd edin.',
    title: 'Satıcı və admin girişi',
    subtitle: 'Satıcı hesabınıza və ya admin panelinə e-poçt və şifrə ilə daxil olun',
    failed: 'Giriş alınmadı',
    hidePassword: 'Şifrəni gizlət',
    showPassword: 'Şifrəni göstər',
    signingIn: 'Daxil olunur...',
    question: 'Məhsul elan etmək istəyirsiniz?',
    create: 'Satıcı hesabı yaradın',
  },
  ru: {
    rateLimited: 'Слишком много неудачных попыток входа. Подождите 15 минут и повторите попытку.',
    title: 'Вход для продавца и администратора',
    subtitle: 'Войдите в аккаунт продавца или панель администратора с помощью электронной почты и пароля',
    failed: 'Не удалось войти',
    hidePassword: 'Скрыть пароль',
    showPassword: 'Показать пароль',
    signingIn: 'Вход...',
    question: 'Хотите размещать фермерские продукты?',
    create: 'Создать аккаунт продавца',
  },
};

export default function LoginPage() {
  const locale = useLocale();
  const text = copy[locale] || copy.en;
  const t = useTranslations('auth');
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login } = useAuth();
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const user = await login(form.email, form.password);
      toast.success(`${t('welcomeBack')} ${user.first_name}!`);
      const requestedRedirect = searchParams.get('redirect');
      const safeRedirect = requestedRedirect?.startsWith(`/${locale}/`) &&
        !requestedRedirect.startsWith('//')
        ? requestedRedirect
        : null;
      if (safeRedirect) router.push(safeRedirect);
      else if (user.role === 'admin') router.push(`/${locale}/admin`);
      else if (user.role === 'farmer') router.push(`/${locale}/farmer`);
      else router.push(`/${locale}`);
    } catch (err) {
      if (
        err.response?.status === 429 &&
        err.response?.data?.code === 'AUTH_RATE_LIMITED'
      ) {
        toast.error(text.rateLimited);
        return;
      }
      if (err.response?.data?.code === 'EMAIL_NOT_VERIFIED') {
        toast.error(err.response.data.error);
        router.push(
          `/${locale}/verify-email?email=${encodeURIComponent(err.response.data.email || form.email)}`
        );
        return;
      }
      toast.error(err.response?.data?.error || text.failed);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-10 bg-gradient-to-br from-[#eef7ec] via-[#f7f4ea] to-white">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link href={`/${locale}`} className="inline-flex items-center gap-2 mb-4">
            <Leaf className="w-8 h-8 text-primary-600" />
            <span className="text-2xl font-bold text-primary-700">Bagimdan</span>
          </Link>
          <h1 className="text-2xl font-bold text-gray-900">
            {text.title}
          </h1>
          <p className="text-gray-600 mt-1">
            {text.subtitle}
          </p>
        </div>

        <div className="card p-8 shadow-lg shadow-green-950/10">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t('email')}</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" aria-hidden="true" />
                <input
                  type="email"
                  name="email"
                  required
                  autoComplete="email"
                  value={form.email}
                  onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                  className="input pl-10"
                  placeholder="you@example.com"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t('password')}</label>
              <div className="relative">
                <LockKeyhole className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" aria-hidden="true" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  required
                  autoComplete="current-password"
                  value={form.password}
                  onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                  className="input pl-10 pr-11"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(value => !value)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-800"
                  aria-label={showPassword ? text.hidePassword : text.showPassword}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex justify-end">
              <Link href={`/${locale}/forgot-password`} className="text-sm text-primary-600 hover:underline">{t('forgotPassword')}</Link>
            </div>

            <button type="submit" disabled={loading} className="btn-primary w-full justify-center gap-2">
              {loading ? <><Loader className="w-4 h-4 animate-spin" /> {text.signingIn}</> : t('loginBtn')}
            </button>
          </form>

          <p className="text-center text-sm text-gray-600 mt-6">
            {text.question}{' '}
            <Link href={`/${locale}/register`} className="text-primary-600 font-medium hover:underline">
              {text.create}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
