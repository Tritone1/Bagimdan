'use client';

import { useEffect, useState } from 'react';
import { useLocale } from 'next-intl';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { CheckCircle2, Loader, LockKeyhole, UserRound } from 'lucide-react';
import toast from 'react-hot-toast';
import { auth as authApi } from '../../../lib/api';
import { useAuth } from '../../../context/AuthContext';

const copy = {
  en: {
    title: 'My Profile',
    subtitle: 'Update your personal account details and password.',
    personal: 'Personal details',
    firstName: 'First name',
    lastName: 'Last name',
    phone: 'Phone number',
    email: 'Sign-in email',
    verified: 'Verified',
    save: 'Save profile',
    saving: 'Saving...',
    saved: 'Profile updated',
    saveError: 'Could not update profile',
    sellerTitle: 'Public seller profile',
    sellerMessage: 'Manage the farm name, public contact details, description and seller photo shown on your advertisements.',
    sellerButton: 'Edit public seller profile',
    passwordTitle: 'Change password',
    currentPassword: 'Current password',
    newPassword: 'New password',
    passwordHint: 'At least 8 characters',
    changePassword: 'Change password',
    changing: 'Changing...',
    passwordChanged: 'Password changed',
    passwordError: 'Could not change password',
  },
  az: {
    title: 'Profilim',
    subtitle: 'Şəxsi hesab məlumatlarınızı və şifrənizi yeniləyin.',
    personal: 'Şəxsi məlumatlar',
    firstName: 'Ad',
    lastName: 'Soyad',
    phone: 'Telefon nömrəsi',
    email: 'Giriş e-poçtu',
    verified: 'Təsdiqlənib',
    save: 'Profili saxla',
    saving: 'Saxlanılır...',
    saved: 'Profil yeniləndi',
    saveError: 'Profili yeniləmək mümkün olmadı',
    sellerTitle: 'İctimai satıcı profili',
    sellerMessage: 'Elanlarda görünən təsərrüfat adını, ictimai əlaqə məlumatlarını, təsviri və satıcı şəklini idarə edin.',
    sellerButton: 'İctimai satıcı profilini redaktə et',
    passwordTitle: 'Şifrəni dəyiş',
    currentPassword: 'Cari şifrə',
    newPassword: 'Yeni şifrə',
    passwordHint: 'Ən azı 8 simvol',
    changePassword: 'Şifrəni dəyiş',
    changing: 'Dəyişdirilir...',
    passwordChanged: 'Şifrə dəyişdirildi',
    passwordError: 'Şifrəni dəyişmək mümkün olmadı',
  },
  ru: {
    title: 'Мой профиль',
    subtitle: 'Обновите личные данные и пароль.',
    personal: 'Личные данные',
    firstName: 'Имя',
    lastName: 'Фамилия',
    phone: 'Номер телефона',
    email: 'Электронная почта для входа',
    verified: 'Подтверждено',
    save: 'Сохранить профиль',
    saving: 'Сохранение...',
    saved: 'Профиль обновлён',
    saveError: 'Не удалось обновить профиль',
    sellerTitle: 'Публичный профиль продавца',
    sellerMessage: 'Управляйте названием хозяйства, контактами, описанием и фотографией, которые видны в объявлениях.',
    sellerButton: 'Редактировать профиль продавца',
    passwordTitle: 'Изменить пароль',
    currentPassword: 'Текущий пароль',
    newPassword: 'Новый пароль',
    passwordHint: 'Не менее 8 символов',
    changePassword: 'Изменить пароль',
    changing: 'Изменение...',
    passwordChanged: 'Пароль изменён',
    passwordError: 'Не удалось изменить пароль',
  },
};

export default function ProfilePage() {
  const locale = useLocale();
  const text = copy[locale] || copy.en;
  const router = useRouter();
  const { user, loading, updateProfile, logout } = useAuth();
  const [saving, setSaving] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [form, setForm] = useState({ first_name: '', last_name: '', phone: '' });
  const [passwords, setPasswords] = useState({ current_password: '', new_password: '' });

  useEffect(() => {
    if (!loading && !user) {
      router.replace(`/${locale}/login?redirect=/${locale}/profile`);
      return;
    }
    if (user) {
      setForm({
        first_name: user.first_name || '',
        last_name: user.last_name || '',
        phone: user.phone || '',
      });
    }
  }, [loading, locale, router, user]);

  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      await updateProfile(form);
      toast.success(text.saved);
    } catch (error) {
      toast.error(
        error.response?.data?.errors?.[0]?.msg ||
        error.response?.data?.error ||
        text.saveError
      );
    } finally {
      setSaving(false);
    }
  };

  const changePassword = async (event) => {
    event.preventDefault();
    setChangingPassword(true);
    try {
      await authApi.changePassword(passwords);
      setPasswords({ current_password: '', new_password: '' });
      toast.success(text.passwordChanged);
      await logout();
      router.replace(`/${locale}/login`);
    } catch (error) {
      toast.error(error.response?.data?.error || text.passwordError);
    } finally {
      setChangingPassword(false);
    }
  };

  if (loading || !user) {
    return (
      <div className="min-h-[55vh] grid place-items-center">
        <Loader className="w-7 h-7 animate-spin text-primary-700" />
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <div className="flex items-center gap-3 mb-2">
        <UserRound className="w-7 h-7 text-primary-700" />
        <h1 className="text-2xl font-bold text-gray-900">{text.title}</h1>
      </div>
      <p className="text-sm text-gray-600 mb-7">{text.subtitle}</p>

      <form onSubmit={save} className="card p-5 sm:p-6 space-y-4">
        <h2 className="font-semibold text-gray-900">{text.personal}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block text-sm font-medium text-gray-700">
            {text.firstName}
            <input
              required
              value={form.first_name}
              onChange={(event) => setForm((current) => ({ ...current, first_name: event.target.value }))}
              className="input mt-1"
              autoComplete="given-name"
            />
          </label>
          <label className="block text-sm font-medium text-gray-700">
            {text.lastName}
            <input
              required
              value={form.last_name}
              onChange={(event) => setForm((current) => ({ ...current, last_name: event.target.value }))}
              className="input mt-1"
              autoComplete="family-name"
            />
          </label>
        </div>
        <label className="block text-sm font-medium text-gray-700">
          {text.phone}
          <input
            value={form.phone}
            onChange={(event) => setForm((current) => ({ ...current, phone: event.target.value }))}
            className="input mt-1"
            autoComplete="tel"
            placeholder="+994 50 000 00 00"
          />
        </label>
        <label className="block text-sm font-medium text-gray-700">
          {text.email}
          <span className="relative block mt-1">
            <input value={user.email} readOnly className="input bg-gray-100 pr-28" />
            {user.email_verified_at && (
              <span className="absolute right-3 top-1/2 -translate-y-1/2 inline-flex items-center gap-1 text-xs font-semibold text-green-700">
                <CheckCircle2 className="w-4 h-4" /> {text.verified}
              </span>
            )}
          </span>
        </label>
        <button type="submit" disabled={saving} className="btn-primary justify-center gap-2">
          {saving && <Loader className="w-4 h-4 animate-spin" />}
          {saving ? text.saving : text.save}
        </button>
      </form>

      {user.role === 'farmer' && (
        <section className="card p-5 sm:p-6 mt-6">
          <h2 className="font-semibold text-gray-900">{text.sellerTitle}</h2>
          <p className="text-sm leading-6 text-gray-600 mt-2 mb-4">{text.sellerMessage}</p>
          <Link href={`/${locale}/farmer/profile`} className="btn-outline">
            {text.sellerButton}
          </Link>
        </section>
      )}

      <form onSubmit={changePassword} className="card p-5 sm:p-6 mt-6 space-y-4">
        <div className="flex items-center gap-2">
          <LockKeyhole className="w-5 h-5 text-primary-700" />
          <h2 className="font-semibold text-gray-900">{text.passwordTitle}</h2>
        </div>
        <label className="block text-sm font-medium text-gray-700">
          {text.currentPassword}
          <input
            type="password"
            required
            value={passwords.current_password}
            onChange={(event) => setPasswords((current) => ({
              ...current,
              current_password: event.target.value,
            }))}
            className="input mt-1"
            autoComplete="current-password"
          />
        </label>
        <label className="block text-sm font-medium text-gray-700">
          {text.newPassword}
          <input
            type="password"
            required
            minLength={8}
            value={passwords.new_password}
            onChange={(event) => setPasswords((current) => ({
              ...current,
              new_password: event.target.value,
            }))}
            className="input mt-1"
            autoComplete="new-password"
          />
          <span className="block text-xs text-gray-500 mt-1">{text.passwordHint}</span>
        </label>
        <button
          type="submit"
          disabled={changingPassword}
          className="btn-outline justify-center gap-2"
        >
          {changingPassword && <Loader className="w-4 h-4 animate-spin" />}
          {changingPassword ? text.changing : text.changePassword}
        </button>
      </form>
    </div>
  );
}
