'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';
import { useAuth } from '../../../context/AuthContext';
import toast from 'react-hot-toast';
import { Leaf, Loader } from 'lucide-react';
import { AzerbaijanLocationSelect } from '../../../lib/azerbaijanLocations';

const copy = {
  en: {
    title: 'Create a seller account',
    subtitle: 'Advertise your farm products and let buyers contact you directly',
    buyerNotice: 'Buyer accounts are not needed. Buyers can browse every listing and contact sellers without creating an account.',
    phone: 'Public contact phone *',
    passwordHint: 'Minimum 8 characters',
    farmPlaceholder: 'e.g. Mammadov Family Farm',
    verification: 'After verifying your email, you can create listings. Product listings are checked before publication.',
    creating: 'Creating account...',
    submit: 'Create seller account',
    failed: 'Registration failed',
  },
  az: {
    title: 'Satıcı hesabı yaradın',
    subtitle: 'Məhsullarınızı elan edin və alıcılarla birbaşa əlaqə saxlayın',
    buyerNotice: 'Alıcı hesabına ehtiyac yoxdur. Alıcılar bütün elanlara baxa və satıcılarla hesab yaratmadan əlaqə saxlaya bilərlər.',
    phone: 'İctimai əlaqə telefonu *',
    passwordHint: 'Ən azı 8 simvol',
    farmPlaceholder: 'məs. Məmmədov Ailə Ferması',
    verification: 'E-poçtunuzu təsdiqlədikdən sonra elan yarada bilərsiniz. Məhsul elanları dərc edilməzdən əvvəl yoxlanılır.',
    creating: 'Hesab yaradılır...',
    submit: 'Satıcı hesabı yaradın',
    failed: 'Qeydiyyat alınmadı',
  },
  ru: {
    title: 'Создать аккаунт продавца',
    subtitle: 'Размещайте фермерские продукты, чтобы покупатели связывались с вами напрямую',
    buyerNotice: 'Покупателям аккаунт не нужен. Они могут просматривать объявления и связываться с продавцами без регистрации.',
    phone: 'Публичный контактный телефон *',
    passwordHint: 'Не менее 8 символов',
    farmPlaceholder: 'например, семейное хозяйство Мамедовых',
    verification: 'После подтверждения почты вы сможете создавать объявления. Перед публикацией продукты проходят проверку.',
    creating: 'Создание аккаунта...',
    submit: 'Создать аккаунт продавца',
    failed: 'Не удалось зарегистрироваться',
  },
};

export default function RegisterPage() {
  const locale = useLocale();
  const text = copy[locale] || copy.en;
  const t = useTranslations('auth');
  const router = useRouter();
  const { register } = useAuth();
  const [form, setForm] = useState({
    email: '', password: '', first_name: '', last_name: '',
    phone: '', role: 'farmer', farm_name: '', farm_location: '',
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const registration = await register({ ...form, locale });
      if (registration.requiresEmailVerification) {
        toast.success(registration.message);
        router.push(`/${locale}/verify-email?email=${encodeURIComponent(form.email)}`);
        return;
      }
      router.push(`/${locale}/farmer`);
    } catch (err) {
      toast.error(err.response?.data?.errors?.[0]?.msg || err.response?.data?.error || text.failed);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-8 bg-gradient-to-br from-primary-50 to-white">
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

        <div className="card p-8">
          <div className="mb-5 rounded-xl border border-primary-200 bg-primary-50 p-3 text-sm text-primary-900">
            {text.buyerNotice}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">{t('firstName')}</label>
                <input required value={form.first_name} onChange={e => setForm(f => ({ ...f, first_name: e.target.value }))} className="input text-sm" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">{t('lastName')}</label>
                <input required value={form.last_name} onChange={e => setForm(f => ({ ...f, last_name: e.target.value }))} className="input text-sm" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">{t('email')}</label>
              <input type="email" required value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} className="input text-sm" />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                {text.phone}
              </label>
              <input required value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} className="input text-sm" placeholder="+994 50 123 4567" />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">{t('password')}</label>
              <input type="password" required minLength={8} value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} className="input text-sm" />
              <p className="text-xs text-gray-400 mt-1">{text.passwordHint}</p>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">{t('farmName')} *</label>
              <input required value={form.farm_name} onChange={e => setForm(f => ({ ...f, farm_name: e.target.value }))} className="input text-sm" placeholder={text.farmPlaceholder} />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">{t('farmLocation')}</label>
              <AzerbaijanLocationSelect
                locale={locale}
                value={form.farm_location}
                onChange={e => setForm(f => ({ ...f, farm_location: e.target.value }))}
                className="input text-sm"
                required
              />
            </div>
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-800">
              {text.verification}
            </div>

            <button type="submit" disabled={loading} className="btn-primary w-full justify-center gap-2">
              {loading
                ? <><Loader className="w-4 h-4 animate-spin" /> {text.creating}</>
                : text.submit}
            </button>
          </form>

          <p className="text-center text-sm text-gray-600 mt-6">
            {t('haveAccount')}{' '}
            <Link href={`/${locale}/login`} className="text-primary-600 font-medium hover:underline">{t('loginBtn')}</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
