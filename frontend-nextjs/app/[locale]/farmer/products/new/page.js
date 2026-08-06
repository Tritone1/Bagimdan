'use client';

import { useEffect, useState } from 'react';
import { useLocale } from 'next-intl';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { Loader, ShoppingBasket, Store, Upload } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { categories as categoriesApi, products as productsApi } from '../../../../../lib/api';
import { localizedCategory } from '../../../../../lib/localization';

const copy = {
  en: {
    title: 'Create a product listing',
    subtitle: 'Advertise your farm product and let interested buyers contact you directly.',
    notice: 'Your advertisement is not published immediately. The title, description, category and photo are checked together to confirm that it is an agricultural product. Uncertain results remain hidden for manual review.',
    imageTitle: 'Product photo',
    upload: 'Upload photo',
    details: 'Product information',
    name: 'Product name',
    namePlaceholder: 'e.g. Fresh mountain honey',
    description: 'Description',
    descriptionPlaceholder: 'Describe the product, where it was produced and its current condition.',
    category: 'Category',
    selectCategory: 'Select a category',
    loadingCategories: 'Loading categories...',
    categoryLoadError: 'Categories could not be loaded.',
    retry: 'Try again',
    pricing: 'Advertised price and availability',
    price: 'Advertised price (₼)',
    saleMode: 'Selling format',
    retail: 'Retail — smaller quantities',
    wholesale: 'Wholesale — bulk quantities',
    both: 'Retail and wholesale',
    unit: 'Unit',
    quantity: 'Available quantity',
    sku: 'Internal code (optional)',
    attributes: 'Product attributes',
    organic: 'Organic',
    seasonal: 'Seasonal',
    harvest: 'Harvest date',
    submit: 'Submit for product check',
    checking: 'Checking...',
    cancel: 'Cancel',
    photoError: 'Add a clear product photo so the advertisement can be checked.',
    categoryError: 'Choose the category that best matches the agricultural product.',
    createError: 'Failed to create the listing.',
    approved: 'The agricultural product check passed and your listing is published.',
    rejected: 'The listing did not pass the agricultural product check.',
    pending: 'Your listing remains hidden while its information and photo are reviewed.',
    sellTab: 'I am selling',
    buyTab: 'I am looking for',
  },
  az: {
    title: 'Məhsul elanı yaradın',
    subtitle: 'Ferma məhsulunuzu elan edin və maraqlanan alıcıların sizinlə birbaşa əlaqə saxlamasına imkan verin.',
    notice: 'Elanınız dərhal dərc edilmir. Başlıq, təsvir, kateqoriya və şəkil birlikdə yoxlanılaraq kənd təsərrüfatı məhsulu olduğu təsdiqlənir. Şübhəli nəticələr əl ilə yoxlama üçün gizli saxlanılır.',
    imageTitle: 'Məhsul şəkli',
    upload: 'Şəkil yüklə',
    details: 'Məhsul məlumatları',
    name: 'Məhsulun adı',
    namePlaceholder: 'məs. Təbii dağ balı',
    description: 'Təsvir',
    descriptionPlaceholder: 'Məhsulu, harada istehsal olunduğunu və hazırkı vəziyyətini təsvir edin.',
    category: 'Kateqoriya',
    selectCategory: 'Kateqoriya seçin',
    loadingCategories: 'Kateqoriyalar yüklənir...',
    categoryLoadError: 'Kateqoriyalar yüklənə bilmədi.',
    retry: 'Yenidən cəhd et',
    pricing: 'Elan qiyməti və mövcudluq',
    price: 'Elan qiyməti (₼)',
    saleMode: 'Satış forması',
    retail: 'Pərakəndə — az miqdarda',
    wholesale: 'Topdan — böyük miqdarda',
    both: 'Pərakəndə və topdan',
    unit: 'Ölçü vahidi',
    quantity: 'Mövcud miqdar',
    sku: 'Daxili kod (istəyə bağlı)',
    attributes: 'Məhsul xüsusiyyətləri',
    organic: 'Orqanik',
    seasonal: 'Mövsümi',
    harvest: 'Yığım tarixi',
    submit: 'Məhsul yoxlamasına göndər',
    checking: 'Yoxlanılır...',
    cancel: 'Ləğv et',
    photoError: 'Elanın yoxlanılması üçün məhsulun aydın şəklini əlavə edin.',
    categoryError: 'Kənd təsərrüfatı məhsuluna ən uyğun kateqoriyanı seçin.',
    createError: 'Elan yaradıla bilmədi.',
    approved: 'Kənd təsərrüfatı məhsulu yoxlamadan keçdi və elanınız dərc edildi.',
    rejected: 'Elan kənd təsərrüfatı məhsulu yoxlamasından keçmədi.',
    pending: 'Məlumat və şəkil yoxlanılan müddətdə elanınız gizli saxlanılır.',
    sellTab: 'Satıram',
    buyTab: 'Axtarıram',
  },
  ru: {
    title: 'Создать объявление о продукте',
    subtitle: 'Разместите фермерский продукт, чтобы покупатели могли связаться с вами напрямую.',
    notice: 'Объявление не публикуется сразу. Название, описание, категория и фотография проверяются вместе, чтобы подтвердить, что это сельскохозяйственный продукт. Неоднозначные результаты остаются скрытыми до ручной проверки.',
    imageTitle: 'Фотография продукта',
    upload: 'Загрузить фото',
    details: 'Информация о продукте',
    name: 'Название продукта',
    namePlaceholder: 'например, свежий горный мёд',
    description: 'Описание',
    descriptionPlaceholder: 'Опишите продукт, место производства и его текущее состояние.',
    category: 'Категория',
    selectCategory: 'Выберите категорию',
    loadingCategories: 'Загрузка категорий...',
    categoryLoadError: 'Не удалось загрузить категории.',
    retry: 'Попробовать снова',
    pricing: 'Цена и наличие',
    price: 'Цена в объявлении (₼)',
    saleMode: 'Формат продажи',
    retail: 'Розница — небольшими партиями',
    wholesale: 'Опт — крупными партиями',
    both: 'Розница и опт',
    unit: 'Единица измерения',
    quantity: 'Доступное количество',
    sku: 'Внутренний код (необязательно)',
    attributes: 'Характеристики продукта',
    organic: 'Органический',
    seasonal: 'Сезонный',
    harvest: 'Дата сбора',
    submit: 'Отправить на проверку',
    checking: 'Проверка...',
    cancel: 'Отмена',
    photoError: 'Добавьте чёткую фотографию продукта для проверки объявления.',
    categoryError: 'Выберите категорию, которая лучше всего соответствует сельскохозяйственному продукту.',
    createError: 'Не удалось создать объявление.',
    approved: 'Продукт прошёл проверку, и объявление опубликовано.',
    rejected: 'Объявление не прошло проверку сельскохозяйственного продукта.',
    pending: 'Объявление скрыто, пока информация и фотография проходят проверку.',
    sellTab: 'Продаю',
    buyTab: 'Ищу',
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

export default function NewProductPage() {
  const locale = useLocale();
  const text = copy[locale] || copy.en;
  const router = useRouter();
  const [categories, setCategories] = useState([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [categoriesError, setCategoriesError] = useState(false);
  const [categoryReload, setCategoryReload] = useState(0);
  const [saving, setSaving] = useState(false);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [form, setForm] = useState({
    name: '',
    description: '',
    price: '',
    sku: '',
    stock_quantity: '',
    unit: 'kg',
    sale_mode: 'RETAIL',
    category_id: '',
    is_organic: false,
    is_seasonal: false,
    harvest_date: '',
  });

  useEffect(() => {
    setCategoriesLoading(true);
    setCategoriesError(false);
    categoriesApi.list()
      .then(response => {
        const result = Array.isArray(response.data) ? response.data : [];
        setCategories(result);
        setCategoriesError(result.length === 0);
      })
      .catch(() => {
        setCategories([]);
        setCategoriesError(true);
      })
      .finally(() => setCategoriesLoading(false));
  }, [categoryReload]);

  useEffect(() => () => {
    if (imagePreview?.startsWith('blob:')) {
      URL.revokeObjectURL(imagePreview);
    }
  }, [imagePreview]);

  const handleImageChange = event => {
    const file = event.target.files[0];
    if (!file) return;
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const handleSubmit = async event => {
    event.preventDefault();
    if (!imageFile) {
      toast.error(text.photoError);
      return;
    }
    if (!form.category_id) {
      toast.error(text.categoryError);
      return;
    }

    setSaving(true);
    try {
      const { data: product } = await productsApi.create({
        ...form,
        price: Number(form.price),
        stock_quantity: Number.parseInt(form.stock_quantity, 10) || 0,
      });

      const imageData = new FormData();
      imageData.append('image', imageFile);
      imageData.append('product_id', product.id);
      imageData.append('is_primary', 'true');
      const uploadResponse = await api.post('/api/uploads/product-image', imageData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const moderation = uploadResponse.data.moderation;

      if (moderation?.status === 'published') toast.success(text.approved);
      else if (moderation?.status === 'rejected') toast.error(moderation.reason || text.rejected);
      else toast.success(moderation?.reason || text.pending);

      router.push(`/${locale}/farmer/products`);
    } catch (error) {
      toast.error(error.response?.data?.error || text.createError);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <div className="mb-6 grid grid-cols-2 rounded-2xl bg-gray-100 p-1">
        <span className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-white px-3 text-sm font-bold text-primary-800 shadow-sm">
          <Store className="h-4 w-4" /> {text.sellTab}
        </span>
        <Link href={`/${locale}/buy-requests/new`} className="flex min-h-11 items-center justify-center gap-2 rounded-xl px-3 text-sm font-bold text-gray-600 hover:bg-white">
          <ShoppingBasket className="h-4 w-4" /> {text.buyTab}
        </Link>
      </div>
      <h1 className="text-2xl font-bold mb-2">{text.title}</h1>
      <p className="text-sm text-gray-600 mb-6">{text.subtitle}</p>
      <div className="mb-6 rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm leading-6 text-blue-900">
        {text.notice}
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <section className="card p-5">
          <h2 className="font-semibold mb-3">{text.imageTitle}</h2>
          <label className="cursor-pointer block w-fit">
            {imagePreview ? (
              <div className="relative w-40 h-40 mb-2">
                <Image
                  src={imagePreview}
                  alt={text.imageTitle}
                  fill
                  sizes="160px"
                  unoptimized
                  className="object-cover rounded-xl"
                />
              </div>
            ) : (
              <div className="w-40 h-40 border-2 border-dashed border-gray-200 rounded-xl flex flex-col items-center justify-center text-gray-500 hover:border-primary-400 transition-colors">
                <Upload className="w-8 h-8 mb-2" />
                <span className="text-sm">{text.upload}</span>
              </div>
            )}
            <input type="file" required accept="image/jpeg,image/png,image/webp" onChange={handleImageChange} className="hidden" />
          </label>
        </section>

        <section className="card p-5 space-y-4">
          <h2 className="font-semibold">{text.details}</h2>
          <label className="block text-sm font-medium text-gray-700">
            {text.name} *
            <input required value={form.name} onChange={event => setForm(current => ({ ...current, name: event.target.value }))} className="input mt-1" placeholder={text.namePlaceholder} />
          </label>
          <label className="block text-sm font-medium text-gray-700">
            {text.description} *
            <textarea required minLength={10} value={form.description} onChange={event => setForm(current => ({ ...current, description: event.target.value }))} rows={4} className="input resize-none mt-1" placeholder={text.descriptionPlaceholder} />
          </label>
          <label className="block text-sm font-medium text-gray-700">
            {text.category} *
            <select required disabled={categoriesLoading || categoriesError} value={form.category_id} onChange={event => setForm(current => ({ ...current, category_id: event.target.value }))} className="input mt-1 disabled:bg-gray-100">
              <option value="">{categoriesLoading ? text.loadingCategories : text.selectCategory}</option>
              {categories.map(category => (
                <option key={category.id} value={category.id}>
                  {localizedCategory(category, locale)}
                </option>
              ))}
            </select>
            {categoriesError && (
              <span className="mt-2 flex items-center justify-between gap-3 text-sm text-red-700">
                {text.categoryLoadError}
                <button type="button" onClick={() => setCategoryReload(value => value + 1)} className="font-bold underline">
                  {text.retry}
                </button>
              </span>
            )}
          </label>
        </section>

        <section className="card p-5 space-y-4">
          <h2 className="font-semibold">{text.pricing}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block text-sm font-medium text-gray-700">
              {text.price} *
              <input required type="number" step="0.01" min="0.01" value={form.price} onChange={event => setForm(current => ({ ...current, price: event.target.value }))} className="input mt-1" placeholder="0.00" />
            </label>
            <label className="block text-sm font-medium text-gray-700">
              {text.unit}
              <select value={form.unit} onChange={event => setForm(current => ({ ...current, unit: event.target.value }))} className="input mt-1">
                {unitOptions.map(unit => <option key={unit.value} value={unit.value}>{unit[locale] || unit.en}</option>)}
              </select>
            </label>
            <label className="block text-sm font-medium text-gray-700">
              {text.quantity}
              <input type="number" min="0" step="1" value={form.stock_quantity} onChange={event => setForm(current => ({ ...current, stock_quantity: event.target.value }))} className="input mt-1" placeholder="0" />
            </label>
            <label className="block text-sm font-medium text-gray-700 sm:col-span-2">
              {text.saleMode}
              <select value={form.sale_mode} onChange={event => setForm(current => ({ ...current, sale_mode: event.target.value }))} className="input mt-1">
                <option value="RETAIL">{text.retail}</option>
                <option value="WHOLESALE">{text.wholesale}</option>
                <option value="BOTH">{text.both}</option>
              </select>
            </label>
          </div>
          <label className="block text-sm font-medium text-gray-700">
            {text.sku}
            <input value={form.sku} onChange={event => setForm(current => ({ ...current, sku: event.target.value }))} className="input mt-1" placeholder="MƏHSUL-001" />
          </label>
        </section>

        <section className="card p-5 space-y-4">
          <h2 className="font-semibold">{text.attributes}</h2>
          <div className="flex flex-wrap gap-5">
            <label className="flex items-center gap-2 text-sm text-gray-700">
              <input type="checkbox" checked={form.is_organic} onChange={event => setForm(current => ({ ...current, is_organic: event.target.checked }))} />
              {text.organic}
            </label>
            <label className="flex items-center gap-2 text-sm text-gray-700">
              <input type="checkbox" checked={form.is_seasonal} onChange={event => setForm(current => ({ ...current, is_seasonal: event.target.checked }))} />
              {text.seasonal}
            </label>
          </div>
          <label className="block text-sm font-medium text-gray-700">
            {text.harvest}
            <input type="date" value={form.harvest_date} onChange={event => setForm(current => ({ ...current, harvest_date: event.target.value }))} className="input mt-1" />
          </label>
        </section>

        <div className="flex flex-wrap gap-3">
          <button type="submit" disabled={saving} className="btn-primary flex items-center gap-2">
            {saving && <Loader className="w-4 h-4 animate-spin" />}
            {saving ? text.checking : text.submit}
          </button>
          <button type="button" onClick={() => router.back()} className="btn-outline">{text.cancel}</button>
        </div>
      </form>
    </div>
  );
}
