'use client';

import { useState } from 'react';
import { useLocale } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { CheckCircle, Eye, EyeOff, Loader, LockKeyhole } from 'lucide-react';
import { auth as authApi } from '../../../lib/api';

const copy = {
  en: {
    invalid: 'This password reset link is invalid',
    short: 'Password must contain at least 8 characters',
    mismatch: 'Passwords do not match',
    expired: 'The reset link is invalid or has expired',
    updated: 'Password updated',
    updatedMessage: 'You can now sign in with your email and new password.',
    continue: 'Continue to sign in',
    title: 'Create a new password',
    hint: 'Use at least 8 characters.',
    missing: 'This password reset link is missing its security token. Request a new link from the forgot-password page.',
    password: 'New password',
    confirm: 'Confirm password',
    hide: 'Hide password',
    show: 'Show password',
    updating: 'Updating...',
    submit: 'Update password',
    back: 'Back to sign in',
  },
  az: {
    invalid: 'Şifrə yeniləmə keçidi etibarsızdır',
    short: 'Şifrə ən azı 8 simvoldan ibarət olmalıdır',
    mismatch: 'Şifrələr uyğun gəlmir',
    expired: 'Yeniləmə keçidi etibarsızdır və ya vaxtı bitib',
    updated: 'Şifrə yeniləndi',
    updatedMessage: 'İndi e-poçt və yeni şifrənizlə daxil ola bilərsiniz.',
    continue: 'Girişə davam et',
    title: 'Yeni şifrə yaradın',
    hint: 'Ən azı 8 simvoldan istifadə edin.',
    missing: 'Şifrə yeniləmə keçidində təhlükəsizlik tokeni yoxdur. Şifrəni unutdum səhifəsindən yeni keçid istəyin.',
    password: 'Yeni şifrə',
    confirm: 'Şifrəni təsdiqləyin',
    hide: 'Şifrəni gizlət',
    show: 'Şifrəni göstər',
    updating: 'Yenilənir...',
    submit: 'Şifrəni yenilə',
    back: 'Girişə qayıt',
  },
  ru: {
    invalid: 'Ссылка для сброса пароля недействительна',
    short: 'Пароль должен содержать не менее 8 символов',
    mismatch: 'Пароли не совпадают',
    expired: 'Ссылка недействительна или срок её действия истёк',
    updated: 'Пароль обновлён',
    updatedMessage: 'Теперь вы можете войти с электронной почтой и новым паролем.',
    continue: 'Перейти ко входу',
    title: 'Создать новый пароль',
    hint: 'Используйте не менее 8 символов.',
    missing: 'В ссылке отсутствует токен безопасности. Запросите новую ссылку на странице восстановления пароля.',
    password: 'Новый пароль',
    confirm: 'Подтвердите пароль',
    hide: 'Скрыть пароль',
    show: 'Показать пароль',
    updating: 'Обновление...',
    submit: 'Обновить пароль',
    back: 'Вернуться ко входу',
  },
};

export default function ResetPasswordPage() {
  const locale = useLocale();
  const text = copy[locale] || copy.en;
  const searchParams = useSearchParams();
  const token = searchParams.get('token');
  const [form, setForm] = useState({ password: '', confirmPassword: '' });
  const [loading, setLoading] = useState(false);
  const [complete, setComplete] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!token) {
      toast.error(text.invalid);
      return;
    }
    if (form.password.length < 8) {
      toast.error(text.short);
      return;
    }
    if (form.password !== form.confirmPassword) {
      toast.error(text.mismatch);
      return;
    }

    setLoading(true);
    try {
      await authApi.resetPassword({ token, password: form.password });
      setComplete(true);
    } catch (error) {
      toast.error(error.response?.data?.error || text.expired);
    } finally {
      setLoading(false);
    }
  };

  if (complete) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4 bg-[#f7f4ea]">
        <div className="card p-8 text-center max-w-md w-full shadow-lg">
          <CheckCircle className="w-14 h-14 text-primary-600 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-gray-900">{text.updated}</h1>
          <p className="text-gray-600 mt-2 mb-6">{text.updatedMessage}</p>
          <Link href={`/${locale}/login`} className="btn-primary w-full">{text.continue}</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-10 bg-gradient-to-br from-[#eef7ec] via-[#f7f4ea] to-white">
      <div className="card p-8 max-w-md w-full shadow-lg shadow-green-950/10">
        <div className="text-center mb-6">
          <LockKeyhole className="w-12 h-12 text-primary-700 mx-auto mb-3" />
          <h1 className="text-2xl font-bold text-gray-900">{text.title}</h1>
          <p className="text-gray-600 mt-1">{text.hint}</p>
        </div>

        {!token ? (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            {text.missing}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{text.password}</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={form.password}
                  onChange={event => setForm(current => ({ ...current, password: event.target.value }))}
                  className="input pr-11"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(value => !value)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-800"
                  aria-label={showPassword ? text.hide : text.show}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{text.confirm}</label>
              <input
                type={showPassword ? 'text' : 'password'}
                required
                minLength={8}
                autoComplete="new-password"
                value={form.confirmPassword}
                onChange={event => setForm(current => ({ ...current, confirmPassword: event.target.value }))}
                className="input"
              />
            </div>

            <button type="submit" disabled={loading} className="btn-primary w-full gap-2">
              {loading ? <><Loader className="w-4 h-4 animate-spin" /> {text.updating}</> : text.submit}
            </button>
          </form>
        )}

        <p className="text-center text-sm text-gray-600 mt-6">
          <Link href={`/${locale}/login`} className="text-primary-700 font-medium hover:underline">{text.back}</Link>
        </p>
      </div>
    </div>
  );
}
