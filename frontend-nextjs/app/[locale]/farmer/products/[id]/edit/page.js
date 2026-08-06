'use client';

import { useEffect, useState } from 'react';
import { useLocale } from 'next-intl';
import { useParams, useRouter } from 'next/navigation';
import { Loader, Save } from 'lucide-react';
import toast from 'react-hot-toast';
import {
  categories as categoriesApi,
  farmer as farmerApi,
  products as productsApi,
} from '../../../../../../lib/api';
import { useAuth } from '../../../../../../context/AuthContext';
import { localizedCategory } from '../../../../../../lib/localization';

const copy = {
  en: {
    title: 'Edit listing',
    details: 'Product information',
    name: 'Product name',
    description: 'Description',
    category: 'Category',
    selectCategory: 'Select a category',
    priceSection: 'Advertised price and availability',
    price: 'Advertised price (₼)',
    saleMode: 'Selling format',
    retail: 'Retail — smaller quantities',
    wholesale: 'Wholesale — bulk quantities',
    both: 'Retail and wholesale',
    quantity: 'Available quantity',
    unit: 'Unit',
    sku: 'Internal code',
    attributes: 'Product attributes',
    organic: 'Organic',
    seasonal: 'Seasonal',
    harvest: 'Harvest date',
    status: 'Listing status',
    draft: 'Draft',
    submitReview: 'Submit for product check',
    pending: 'Pending review',
    rejected: 'Rejected',
    archived: 'Archived',
    save: 'Save changes',
    saving: 'Saving...',
    cancel: 'Cancel',
    loadError: 'Failed to load the listing.',
    updateError: 'Failed to update the listing.',
    updated: 'Listing updated.',
    waiting: 'The updated listing is waiting for review.',
    failedCheck: 'The listing did not pass the product check.',
    loading: 'Loading listing',
  },
  az: {
    title: 'Elanı redaktə edin',
    details: 'Məhsul məlumatları',
    name: 'Məhsulun adı',
    description: 'Təsvir',
    category: 'Kateqoriya',
    selectCategory: 'Kateqoriya seçin',
    priceSection: 'Elan qiyməti və mövcudluq',
    price: 'Elan qiyməti (₼)',
    saleMode: 'Satış forması',
    retail: 'Pərakəndə — az miqdarda',
    wholesale: 'Topdan — böyük miqdarda',
    both: 'Pərakəndə və topdan',
    quantity: 'Mövcud miqdar',
    unit: 'Ölçü vahidi',
    sku: 'Daxili kod',
    attributes: 'Məhsul xüsusiyyətləri',
    organic: 'Orqanik',
    seasonal: 'Mövsümi',
    harvest: 'Yığım tarixi',
    status: 'Elanın statusu',
    draft: 'Qaralama',
    submitReview: 'Məhsul yoxlamasına göndər',
    pending: 'Yoxlama gözləyir',
    rejected: 'Rədd edilib',
    archived: 'Arxivləşdirilib',
    save: 'Dəyişiklikləri saxla',
    saving: 'Saxlanılır...',
    cancel: 'Ləğv et',
    loadError: 'Elan yüklənə bilmədi.',
    updateError: 'Elan yenilənə bilmədi.',
    updated: 'Elan yeniləndi.',
    waiting: 'Yenilənmiş elan yoxlama gözləyir.',
    failedCheck: 'Elan məhsul yoxlamasından keçmədi.',
    loading: 'Elan yüklənir',
  },
  ru: {
    title: 'Редактировать объявление',
    details: 'Информация о продукте',
    name: 'Название продукта',
    description: 'Описание',
    category: 'Категория',
    selectCategory: 'Выберите категорию',
    priceSection: 'Цена и наличие',
    price: 'Цена в объявлении (₼)',
    saleMode: 'Формат продажи',
    retail: 'Розница — небольшими партиями',
    wholesale: 'Опт — крупными партиями',
    both: 'Розница и опт',
    quantity: 'Доступное количество',
    unit: 'Единица измерения',
    sku: 'Внутренний код',
    attributes: 'Характеристики продукта',
    organic: 'Органический',
    seasonal: 'Сезонный',
    harvest: 'Дата сбора',
    status: 'Статус объявления',
    draft: 'Черновик',
    submitReview: 'Отправить на проверку',
    pending: 'На проверке',
    rejected: 'Отклонено',
    archived: 'В архиве',
    save: 'Сохранить изменения',
    saving: 'Сохранение...',
    cancel: 'Отмена',
    loadError: 'Не удалось загрузить объявление.',
    updateError: 'Не удалось обновить объявление.',
    updated: 'Объявление обновлено.',
    waiting: 'Обновлённое объявление ожидает проверки.',
    failedCheck: 'Объявление не прошло проверку продукта.',
    loading: 'Загрузка объявления',
  },
};

const unitOptions = [
  { value: 'kg', en: 'Kilogram (kg)', az: 'Kiloqram (kq)', ru: 'Килограмм (кг)' },
  { value: 'g', en: 'Gram (g)', az: 'Qram (q)', ru: 'Грамм (г)' },
  { value: 'liter', en: 'Liter', az: 'Litr', ru: 'Литр' },
  { value: 'ml', en: 'Milliliter (ml)', az: 'Millilitr (ml)', ru: 'Миллилитр (мл)' },
  { value: 'piece', en: 'Piece', az: 'Ədəd', ru: 'Штука' },
  { value: 'dozen', en: 'Dozen', az: 'Dəstə (12 ədəd)', ru: 'Дюжина (12 шт.)' },
  { value: 'bunch', en: 'Bunch', az: 'Dəstə', ru: 'Пучок' },
  { value: 'box', en: 'Box', az: 'Qutu', ru: 'Коробка' },
  { value: '500g', en: '500 g pack', az: '500 q bağlama', ru: 'Упаковка 500 г' },
  { value: '250g', en: '250 g pack', az: '250 q bağlama', ru: 'Упаковка 250 г' },
  { value: '100g', en: '100 g pack', az: '100 q bağlama', ru: 'Упаковка 100 г' },
];

export default function EditProductPage() {
  const locale = useLocale();
  const { id } = useParams();
  const text = copy[locale] || copy.en;
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(null);
  const [moderation, setModeration] = useState(null);

  useEffect(() => {
    if (authLoading) return;
    if (!user || !['farmer', 'admin'].includes(user.role)) {
      router.replace(`/${locale}/login`);
      return;
    }

    Promise.all([farmerApi.product(id), categoriesApi.list()])
      .then(([productResponse, categoryResponse]) => {
        const product = productResponse.data;
        setModeration({
          status: product.status,
          reason: product.moderation_reason,
        });
        setCategories(Array.isArray(categoryResponse.data) ? categoryResponse.data : []);
        setForm({
          name: product.name || '',
          description: product.description || '',
          price: product.price || '',
          sku: product.sku || '',
          stock_quantity: product.stock_quantity ?? 0,
          unit: product.unit || 'kg',
          sale_mode: product.sale_mode || 'RETAIL',
          category_id: product.category_id || '',
          is_organic: Boolean(product.is_organic),
          is_seasonal: Boolean(product.is_seasonal),
          harvest_date: product.harvest_date?.slice(0, 10) || '',
          status: product.status || 'draft',
        });
      })
      .catch(error => {
        toast.error(error.response?.data?.error || text.loadError);
        router.replace(`/${locale}/farmer/products`);
      })
      .finally(() => setLoading(false));
  }, [authLoading, user, id, router, locale, text.loadError]);

  const updateField = (key, value) => setForm(current => ({ ...current, [key]: value }));

  const handleSubmit = async event => {
    event.preventDefault();
    setSaving(true);
    try {
      const response = await productsApi.update(id, {
        ...form,
        price: Number(form.price),
        stock_quantity: Number(form.stock_quantity),
        category_id: form.category_id || null,
        harvest_date: form.harvest_date || null,
      });
      const result = response.data;
      if (result.status === 'rejected') toast.error(result.moderation?.reason || text.failedCheck);
      else if (result.status === 'pending_review') toast.success(result.moderation?.reason || text.waiting);
      else toast.success(text.updated);
      router.push(`/${locale}/farmer/products`);
    } catch (error) {
      toast.error(error.response?.data?.error || text.updateError);
    } finally {
      setSaving(false);
    }
  };

  if (authLoading || loading || !form) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center">
        <Loader className="w-7 h-7 animate-spin text-primary-700" aria-label={text.loading} />
      </div>
    );
  }

  const moderationLabel = moderation?.status === 'rejected' ? text.rejected : text.pending;

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">{text.title}</h1>
      {moderation?.reason && ['pending_review', 'rejected'].includes(moderation.status) && (
        <div className={`mb-6 rounded-xl border p-4 text-sm leading-6 ${
          moderation.status === 'rejected'
            ? 'border-red-200 bg-red-50 text-red-900'
            : 'border-amber-200 bg-amber-50 text-amber-900'
        }`}>
          <strong className="block mb-1">{moderationLabel}</strong>
          {moderation.reason}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <section className="card p-5 space-y-4">
          <h2 className="font-semibold text-gray-900">{text.details}</h2>
          <label className="block text-sm font-medium text-gray-700">
            {text.name} *
            <input required value={form.name} onChange={event => updateField('name', event.target.value)} className="input mt-1" />
          </label>
          <label className="block text-sm font-medium text-gray-700">
            {text.description} *
            <textarea required minLength={10} value={form.description} onChange={event => updateField('description', event.target.value)} rows={4} className="input resize-none mt-1" />
          </label>
          <label className="block text-sm font-medium text-gray-700">
            {text.category} *
            <select required value={form.category_id} onChange={event => updateField('category_id', event.target.value)} className="input mt-1">
              <option value="">{text.selectCategory}</option>
              {categories.map(category => (
                <option key={category.id} value={category.id}>
                  {localizedCategory(category, locale)}
                </option>
              ))}
            </select>
          </label>
        </section>

        <section className="card p-5 space-y-4">
          <h2 className="font-semibold text-gray-900">{text.priceSection}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block text-sm font-medium text-gray-700">
              {text.price} *
              <input required type="number" min="0.01" step="0.01" value={form.price} onChange={event => updateField('price', event.target.value)} className="input mt-1" />
            </label>
            <label className="block text-sm font-medium text-gray-700">
              {text.quantity}
              <input type="number" min="0" step="1" value={form.stock_quantity} onChange={event => updateField('stock_quantity', event.target.value)} className="input mt-1" />
            </label>
            <label className="block text-sm font-medium text-gray-700">
              {text.unit}
              <select value={form.unit} onChange={event => updateField('unit', event.target.value)} className="input mt-1">
                {unitOptions.map(unit => <option key={unit.value} value={unit.value}>{unit[locale] || unit.en}</option>)}
              </select>
            </label>
            <label className="block text-sm font-medium text-gray-700 sm:col-span-2">
              {text.saleMode}
              <select value={form.sale_mode} onChange={event => updateField('sale_mode', event.target.value)} className="input mt-1">
                <option value="RETAIL">{text.retail}</option>
                <option value="WHOLESALE">{text.wholesale}</option>
                <option value="BOTH">{text.both}</option>
              </select>
            </label>
          </div>
          <label className="block text-sm font-medium text-gray-700">
            {text.sku}
            <input value={form.sku} onChange={event => updateField('sku', event.target.value)} className="input mt-1" />
          </label>
        </section>

        <section className="card p-5 space-y-4">
          <h2 className="font-semibold text-gray-900">{text.attributes}</h2>
          <div className="flex flex-wrap gap-5">
            <label className="flex items-center gap-2 text-sm text-gray-700">
              <input type="checkbox" checked={form.is_organic} onChange={event => updateField('is_organic', event.target.checked)} />
              {text.organic}
            </label>
            <label className="flex items-center gap-2 text-sm text-gray-700">
              <input type="checkbox" checked={form.is_seasonal} onChange={event => updateField('is_seasonal', event.target.checked)} />
              {text.seasonal}
            </label>
          </div>
          <label className="block text-sm font-medium text-gray-700">
            {text.harvest}
            <input type="date" value={form.harvest_date} onChange={event => updateField('harvest_date', event.target.value)} className="input mt-1" />
          </label>
          <label className="block text-sm font-medium text-gray-700">
            {text.status}
            <select value={form.status} onChange={event => updateField('status', event.target.value)} className="input mt-1">
              <option value="draft">{text.draft}</option>
              <option value="published">{text.submitReview}</option>
              {user.role === 'admin' && <option value="pending_review">{text.pending}</option>}
              {user.role === 'admin' && <option value="rejected">{text.rejected}</option>}
              <option value="archived">{text.archived}</option>
            </select>
          </label>
        </section>

        <div className="flex flex-wrap gap-3">
          <button type="submit" disabled={saving} className="btn-primary flex items-center gap-2">
            {saving ? <Loader className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {saving ? text.saving : text.save}
          </button>
          <button type="button" onClick={() => router.back()} className="btn-outline">{text.cancel}</button>
        </div>
      </form>
    </div>
  );
}
