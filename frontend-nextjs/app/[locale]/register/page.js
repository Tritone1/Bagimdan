'use client';
import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';
import { useAuth } from '../../../context/AuthContext';
import toast from 'react-hot-toast';
import { Leaf, Loader, ShoppingBasket, Store } from 'lucide-react';
import { AzerbaijanLocationSelect } from '../../../lib/azerbaijanLocations';

const copy = {
  en: {
    title: 'Create your account',
    subtitle: 'Choose how you want to use Bağımdan',
    buyer: 'I want to buy',
    buyerHelp: 'Post what you need and compare seller responses.',
    seller: 'I want to sell',
    sellerHelp: 'Advertise products and respond to buyer requests.',
    phone: 'Public contact phone *',
    phoneOptional: 'Phone (optional)',
    passwordHint: 'Minimum 8 characters',
    farmPlaceholder: 'e.g. Mammadov Family Farm',
    verification: 'After verifying your email, you can create listings. Product listings are checked before publication.',
    creating: 'Creating account...',
    submit: 'Create account',
    failed: 'Registration failed',
  },
  az: {
    title: 'Hesabınızı yaradın',
    subtitle: 'Bağımdandan necə istifadə edəcəyinizi seçin',
    buyer: 'Almaq istəyirəm',
    buyerHelp: 'Axtardığınızı elan edin və satıcı təkliflərini müqayisə edin.',
    seller: 'Satmaq istəyirəm',
    sellerHelp: 'Məhsulları elan edin və alıcı sorğularına cavab verin.',
    phone: 'İctimai əlaqə telefonu *',
    phoneOptional: 'Telefon (istəyə bağlı)',
    passwordHint: 'Ən azı 8 simvol',
    farmPlaceholder: 'məs. Məmmədov Ailə Ferması',
    verification: 'E-poçtunuzu təsdiqlədikdən sonra elan yarada bilərsiniz. Məhsul elanları dərc edilməzdən əvvəl yoxlanılır.',
    creating: 'Hesab yaradılır...',
    submit: 'Hesab yaradın',
    failed: 'Qeydiyyat alınmadı',
  },
  ru: {
    title: 'Создайте аккаунт',
    subtitle: 'Выберите, как вы хотите использовать Bağımdan',
    buyer: 'Хочу купить',
    buyerHelp: 'Опубликуйте свой запрос и сравнивайте ответы продавцов.',
    seller: 'Хочу продавать',
    sellerHelp: 'Размещайте товары и отвечайте на запросы покупателей.',
    phone: 'Публичный контактный телефон *',
    phoneOptional: 'Телефон (необязательно)',
    passwordHint: 'Не менее 8 символов',
    farmPlaceholder: 'например, семейное хозяйство Мамедовых',
    verification: 'После подтверждения почты вы сможете создавать объявления. Перед публикацией продукты проходят проверку.',
    creating: 'Создание аккаунта...',
    submit: 'Создать аккаунт',
    failed: 'Не удалось зарегистрироваться',
  },
};

export default function RegisterPage() {
  const locale = useLocale();
  const text = copy[locale] || copy.en;
  const t = useTranslations('auth');
  const router = useRouter();
  const searchParams = useSearchParams();
  const { register } = useAuth();
  const [form, setForm] = useState({
    email: '', password: '', first_name: '', last_name: '',
    phone: '', role: searchParams.get('role') === 'buyer' ? 'buyer' : 'farmer', farm_name: '', farm_location: '',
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
      router.push(form.role === 'buyer' ? `/${locale}/buy-requests/new` : `/${locale}/farmer`);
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
          <div className="mb-5 grid grid-cols-2 gap-3" role="group" aria-label={text.subtitle}>
            {[
              { role: 'buyer', label: text.buyer, help: text.buyerHelp, Icon: ShoppingBasket },
              { role: 'farmer', label: text.seller, help: text.sellerHelp, Icon: Store },
            ].map(({ role, label, help, Icon }) => (
              <button
                key={role}
                type="button"
                onClick={() => setForm(current => ({ ...current, role }))}
                className={`min-h-32 rounded-xl border p-3 text-left transition-colors ${form.role === role ? 'border-primary-600 bg-primary-50 text-primary-900' : 'border-gray-200 hover:border-primary-300'}`}
                aria-pressed={form.role === role}
              >
                <Icon className="mb-2 h-5 w-5" />
                <span className="block text-sm font-bold">{label}</span>
                <span className="mt-1 block text-xs leading-5 text-gray-600">{help}</span>
              </button>
            ))}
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
                {form.role === 'farmer' ? text.phone : text.phoneOptional}
              </label>
              <input required={form.role === 'farmer'} value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} className="input text-sm" placeholder="+994 50 123 4567" />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">{t('password')}</label>
              <input type="password" required minLength={8} value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} className="input text-sm" />
              <p className="text-xs text-gray-400 mt-1">{text.passwordHint}</p>
            </div>

            {form.role === 'farmer' && (
              <>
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
              </>
            )}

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
