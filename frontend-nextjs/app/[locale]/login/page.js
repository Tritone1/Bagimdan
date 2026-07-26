'use client';
import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';
import { useAuth } from '../../../context/AuthContext';
import toast from 'react-hot-toast';
import { Eye, EyeOff, Leaf, Loader, LockKeyhole, Mail } from 'lucide-react';

export default function LoginPage() {
  const locale = useLocale();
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
      toast.error(err.response?.data?.error || 'Login failed');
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
          <h1 className="text-2xl font-bold text-gray-900">{t('loginTitle')}</h1>
          <p className="text-gray-600 mt-1">Sign in securely with your email and password</p>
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
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex justify-end">
              <Link href={`/${locale}/forgot-password`} className="text-sm text-primary-600 hover:underline">{t('forgotPassword')}</Link>
            </div>

            <button type="submit" disabled={loading} className="btn-primary w-full justify-center gap-2">
              {loading ? <><Loader className="w-4 h-4 animate-spin" /> Signing in...</> : t('loginBtn')}
            </button>
          </form>

          <p className="text-center text-sm text-gray-600 mt-6">
            {t('noAccount')}{' '}
            <Link href={`/${locale}/register`} className="text-primary-600 font-medium hover:underline">{t('registerBtn')}</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
