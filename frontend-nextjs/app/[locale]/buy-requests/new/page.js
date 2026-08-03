'use client';

import Link from 'next/link';
import { useLocale } from 'next-intl';
import { useRouter } from 'next/navigation';
import { CalendarDays, Loader, PackageSearch, ShoppingBasket, Store } from 'lucide-react';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { useAuth } from '../../../../context/AuthContext';
import { categories as categoriesApi, products as productsApi } from '../../../../lib/api';
import { localizedCategory, localizedUnit } from '../../../../lib/localization';

const units = ['kg', 'g', 'liter', 'piece', 'dozen', 'box'];
const copy = {
  en: {
    sell: 'I am selling', buy: 'I am looking for', title: 'Post what you are looking for',
    subtitle: 'Describe what you need once and let local sellers send you an offer.',
    account: 'Sign in or create a free buyer account to post a request.', signIn: 'Sign in', register: 'Create buyer account',
    details: '1. What do you need?', name: 'Request title', namePlaceholder: 'e.g. Looking for 100 kg of tomatoes',
    description: 'Details', descriptionPlaceholder: 'Describe quality, variety, delivery needs, and any other useful details.',
    category: 'Category', choose: 'Choose a category', amount: '2. Quantity', quantity: 'Quantity', unit: 'Unit',
    budget: '3. Budget and timing', price: 'Target price (optional)', priceHelp: 'Leave blank if you want sellers to propose a price.',
    deadline: 'Needed by (optional)', submit: 'Publish buy request', saving: 'Publishing...', success: 'Your buy request is now live.',
    error: 'Could not publish the buy request.', categoryError: 'Categories could not be loaded.',
  },
  az: {
    sell: 'Satıram', buy: 'Axtarıram', title: 'Axtardığınızı elan edin',
    subtitle: 'Ehtiyacınızı bir dəfə yazın, yerli satıcılar sizə təklif göndərsin.',
    account: 'Sorğu yerləşdirmək üçün daxil olun və ya pulsuz alıcı hesabı yaradın.', signIn: 'Daxil ol', register: 'Alıcı hesabı yarat',
    details: '1. Nə lazımdır?', name: 'Sorğunun başlığı', namePlaceholder: 'məs. 100 kq pomidor axtarıram',
    description: 'Ətraflı məlumat', descriptionPlaceholder: 'Keyfiyyət, növ, çatdırılma və digər vacib məlumatları yazın.',
    category: 'Kateqoriya', choose: 'Kateqoriya seçin', amount: '2. Miqdar', quantity: 'Miqdar', unit: 'Ölçü vahidi',
    budget: '3. Büdcə və vaxt', price: 'Hədəf qiymət (istəyə bağlı)', priceHelp: 'Satıcıların qiymət təklif etməsini istəyirsinizsə, boş saxlayın.',
    deadline: 'Nə vaxta lazımdır (istəyə bağlı)', submit: 'Alış sorğusunu dərc et', saving: 'Dərc olunur...', success: 'Alış sorğunuz dərc edildi.',
    error: 'Alış sorğusu dərc edilə bilmədi.', categoryError: 'Kateqoriyalar yüklənə bilmədi.',
  },
  ru: {
    sell: 'Продаю', buy: 'Ищу', title: 'Опубликуйте, что вы ищете',
    subtitle: 'Опишите свою потребность, и местные продавцы пришлют вам предложения.',
    account: 'Войдите или создайте бесплатный аккаунт покупателя.', signIn: 'Войти', register: 'Создать аккаунт покупателя',
    details: '1. Что вам нужно?', name: 'Заголовок запроса', namePlaceholder: 'напр. Ищу 100 кг помидоров',
    description: 'Подробности', descriptionPlaceholder: 'Опишите качество, сорт, доставку и другие важные детали.',
    category: 'Категория', choose: 'Выберите категорию', amount: '2. Количество', quantity: 'Количество', unit: 'Единица',
    budget: '3. Бюджет и сроки', price: 'Желаемая цена (необязательно)', priceHelp: 'Оставьте пустым, чтобы продавцы предложили цену.',
    deadline: 'Нужно до (необязательно)', submit: 'Опубликовать запрос', saving: 'Публикация...', success: 'Ваш запрос опубликован.',
    error: 'Не удалось опубликовать запрос.', categoryError: 'Не удалось загрузить категории.',
  },
};

export default function NewBuyRequestPage() {
  const locale = useLocale();
  const text = copy[locale] || copy.en;
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [categories, setCategories] = useState([]);
  const [saving, setSaving] = useState(false);
  const [categoryError, setCategoryError] = useState(false);
  const [form, setForm] = useState({
    name: '', description: '', category_id: '', stock_quantity: '', unit: 'kg', price: '', available_until: '',
  });

  useEffect(() => {
    categoriesApi.list()
      .then(({ data }) => setCategories(data))
      .catch(() => setCategoryError(true));
  }, []);

  const set = (key) => (event) => setForm(current => ({ ...current, [key]: event.target.value }));
  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      const { data } = await productsApi.createBuyRequest(form);
      toast.success(text.success);
      router.push(`/${locale}/products/${data.id}`);
    } catch (error) {
      toast.error(error.response?.data?.error || text.error);
    } finally {
      setSaving(false);
    }
  };

  if (authLoading) return <div className="min-h-[50vh] grid place-items-center"><Loader className="h-6 w-6 animate-spin text-primary-700" /></div>;

  if (!user) {
    const redirect = encodeURIComponent(`/${locale}/buy-requests/new`);
    return (
      <div className="mx-auto max-w-xl px-4 py-16">
        <div className="card p-7 text-center sm:p-10">
          <PackageSearch className="mx-auto h-12 w-12 text-primary-700" />
          <h1 className="mt-5 text-2xl font-bold">{text.title}</h1>
          <p className="mt-3 text-gray-600">{text.account}</p>
          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            <Link href={`/${locale}/login?redirect=${redirect}`} className="btn-primary min-h-11">{text.signIn}</Link>
            <Link href={`/${locale}/register?role=buyer`} className="btn-outline min-h-11">{text.register}</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 sm:py-12">
      <div className="mb-6 grid grid-cols-2 rounded-2xl bg-gray-100 p-1">
        <Link href={`/${locale}/farmer/products/new`} className="flex min-h-11 items-center justify-center gap-2 rounded-xl px-3 text-sm font-bold text-gray-600 hover:bg-white">
          <Store className="h-4 w-4" /> {text.sell}
        </Link>
        <span className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-white px-3 text-sm font-bold text-primary-800 shadow-sm">
          <ShoppingBasket className="h-4 w-4" /> {text.buy}
        </span>
      </div>

      <h1 className="text-3xl font-black text-gray-900">{text.title}</h1>
      <p className="mt-2 text-gray-600">{text.subtitle}</p>

      <form onSubmit={submit} className="mt-8 space-y-5">
        <section className="card space-y-4 p-5 sm:p-6">
          <h2 className="font-bold text-gray-900">{text.details}</h2>
          <label className="block text-sm font-medium text-gray-700">
            {text.name} *
            <input required maxLength={300} value={form.name} onChange={set('name')} className="input mt-1 min-h-11" placeholder={text.namePlaceholder} />
          </label>
          <label className="block text-sm font-medium text-gray-700">
            {text.description} *
            <textarea required minLength={10} rows={5} value={form.description} onChange={set('description')} className="input mt-1 resize-none" placeholder={text.descriptionPlaceholder} />
          </label>
          <label className="block text-sm font-medium text-gray-700">
            {text.category} *
            <select required value={form.category_id} onChange={set('category_id')} className="input mt-1 min-h-11">
              <option value="">{text.choose}</option>
              {categories.map(category => <option key={category.id} value={category.id}>{localizedCategory(category, locale)}</option>)}
            </select>
            {categoryError && <span className="mt-1 block text-sm text-red-700">{text.categoryError}</span>}
          </label>
        </section>

        <section className="card p-5 sm:p-6">
          <h2 className="font-bold text-gray-900">{text.amount}</h2>
          <div className="mt-4 grid grid-cols-2 gap-4">
            <label className="block text-sm font-medium text-gray-700">
              {text.quantity}
              <input type="number" min="0" step="1" value={form.stock_quantity} onChange={set('stock_quantity')} className="input mt-1 min-h-11" />
            </label>
            <label className="block text-sm font-medium text-gray-700">
              {text.unit}
              <select value={form.unit} onChange={set('unit')} className="input mt-1 min-h-11">
                {units.map(unit => <option key={unit} value={unit}>{localizedUnit(unit, locale)}</option>)}
              </select>
            </label>
          </div>
        </section>

        <section className="card p-5 sm:p-6">
          <h2 className="font-bold text-gray-900">{text.budget}</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium text-gray-700">
              {text.price}
              <input type="number" min="0.01" step="0.01" value={form.price} onChange={set('price')} className="input mt-1 min-h-11" placeholder="₼ 0.00" />
              <span className="mt-1 block text-xs font-normal text-gray-500">{text.priceHelp}</span>
            </label>
            <label className="block text-sm font-medium text-gray-700">
              <CalendarDays className="mr-1 inline h-4 w-4" /> {text.deadline}
              <input type="date" value={form.available_until} onChange={set('available_until')} className="input mt-1 min-h-11" />
            </label>
          </div>
        </section>

        <button disabled={saving || categoryError} className="btn-primary min-h-12 w-full gap-2 text-base">
          {saving ? <Loader className="h-5 w-5 animate-spin" /> : <ShoppingBasket className="h-5 w-5" />}
          {saving ? text.saving : text.submit}
        </button>
      </form>
    </div>
  );
}
