'use client';
import { useState, useEffect, useCallback } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { useSearchParams, useRouter } from 'next/navigation';
import { products as productsApi, categories as categoriesApi } from '../../../lib/api';
import ProductCard from '../../../components/ProductCard';
import {
  Apple,
  Beef,
  Carrot,
  CookingPot,
  Egg,
  Filter,
  Hexagon,
  LayoutGrid,
  Leaf,
  Milk,
  Package,
  Sprout,
  ShoppingBasket,
  Store,
  Wheat,
  X,
  ChevronDown,
} from 'lucide-react';
import { localizedCategory } from '../../../lib/localization';

const categoryIcons = {
  fruits: Apple,
  apple: Apple,
  vegetables: Carrot,
  carrot: Carrot,
  dairy: Milk,
  milk: Milk,
  eggs: Egg,
  egg: Egg,
  honey: Hexagon,
  'meat-poultry': Beef,
  meat: Beef,
  'grains-legumes': Wheat,
  wheat: Wheat,
  herbs: Leaf,
  leaf: Leaf,
  'seeds-seedlings': Sprout,
  sprout: Sprout,
  'farm-preserves': CookingPot,
  jar: CookingPot,
};

function CategoryIcon({ category, className }) {
  const Icon = categoryIcons[category.slug] || categoryIcons[category.icon] || Package;
  return <Icon aria-hidden="true" className={className} strokeWidth={1.8} />;
}

export default function ProductsPage() {
  const locale = useLocale();
  const t = useTranslations('products');
  const tc = useTranslations('common');
  const router = useRouter();
  const searchParams = useSearchParams();

  const [productList, setProductList] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ total: 0, pages: 1 });
  const [filtersOpen, setFiltersOpen] = useState(false);

  const [filters, setFilters] = useState({
    category: searchParams.get('category') || '',
    type: searchParams.get('type') || '',
    min_price: searchParams.get('min_price') || '',
    max_price: searchParams.get('max_price') || '',
    is_organic: searchParams.get('is_organic') || '',
    is_seasonal: searchParams.get('is_seasonal') || '',
    sort: searchParams.get('sort') || 'created_at',
    order: searchParams.get('order') || 'DESC',
    page: parseInt(searchParams.get('page') || '1'),
  });

  useEffect(() => {
    categoriesApi.list().then(r => setCategories(r.data)).catch(() => {});
  }, []);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const params = Object.fromEntries(
        Object.entries(filters).filter(([, v]) => v !== '' && v !== null)
      );
      const { data } = await productsApi.list(params);
      setProductList(data.products);
      setPagination(data.pagination);
    } catch {
      setProductList([]);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => { fetchProducts(); }, [fetchProducts]);

  const setFilter = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value, page: 1 }));
  };

  const clearFilters = () => {
    setFilters({ category: '', type: '', min_price: '', max_price: '', is_organic: '', is_seasonal: '', sort: 'created_at', order: 'DESC', page: 1 });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <h1 className="text-2xl font-bold text-gray-900">{t('title')} <span className="text-gray-400 text-lg font-normal">({pagination.total})</span></h1>

        <div className="flex items-center gap-3">
          {/* Sort */}
          <select
            value={`${filters.sort}-${filters.order}`}
            onChange={e => {
              const [sort, order] = e.target.value.split('-');
              setFilters(prev => ({ ...prev, sort, order, page: 1 }));
            }}
            className="input text-sm py-2 w-auto"
          >
            <option value="created_at-DESC">{t('sortRelevance')}</option>
            <option value="price-ASC">{t('sortPriceAsc')}</option>
            <option value="price-DESC">{t('sortPriceDesc')}</option>
            <option value="rating-DESC">{t('sortRating')}</option>
          </select>

          {/* Filter toggle */}
          <button onClick={() => setFiltersOpen(v => !v)} className="btn-outline text-sm py-2 flex items-center gap-1">
            <Filter className="w-4 h-4" />
            {t('filter')}
          </button>
        </div>
      </div>

      {/* Filters panel */}
      {filtersOpen && (
        <div className="card p-5 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold">{t('filters')}</h3>
            <button onClick={clearFilters} className="text-sm text-gray-500 hover:text-red-500 flex items-center gap-1">
              <X className="w-3.5 h-3.5" /> {t('clearAll')}
            </button>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {/* Category */}
            <div>
              <label className="text-xs text-gray-500 font-medium mb-1 block">{t('category')}</label>
              <select value={filters.category} onChange={e => setFilter('category', e.target.value)} className="input text-sm py-2">
                <option value="">{t('allCategories')}</option>
                {categories.map(c => (
                  <option key={c.id} value={c.slug}>{localizedCategory(c, locale)}</option>
                ))}
              </select>
            </div>

            {/* Price range */}
            <div>
              <label className="text-xs text-gray-500 font-medium mb-1 block">{t('minPrice')}</label>
              <input type="number" value={filters.min_price} onChange={e => setFilter('min_price', e.target.value)} className="input text-sm py-2" placeholder="0" />
            </div>
            <div>
              <label className="text-xs text-gray-500 font-medium mb-1 block">{t('maxPrice')}</label>
              <input type="number" value={filters.max_price} onChange={e => setFilter('max_price', e.target.value)} className="input text-sm py-2" placeholder="1000" />
            </div>

            {/* Organic & Seasonal */}
            <div className="flex flex-col gap-2 justify-end pb-1">
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input type="checkbox" checked={filters.is_organic === 'true'} onChange={e => setFilter('is_organic', e.target.checked ? 'true' : '')} className="rounded text-primary-600" />
                {t('organic')} {t('only')}
              </label>
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input type="checkbox" checked={filters.is_seasonal === 'true'} onChange={e => setFilter('is_seasonal', e.target.checked ? 'true' : '')} className="rounded text-primary-600" />
                {t('seasonal')} {t('only')}
              </label>
            </div>
          </div>
        </div>
      )}

      {/* Category filter */}
      <div className="-mx-4 mb-7 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
        <div className="flex min-w-max items-center gap-2 sm:min-w-0 sm:flex-wrap">
          <button
            type="button"
            onClick={() => setFilter('category', '')}
            aria-pressed={!filters.category}
            className={`group inline-flex h-11 items-center gap-2 rounded-xl border px-4 text-sm font-semibold shadow-sm transition-all ${
              !filters.category
                ? 'border-primary-700 bg-primary-700 text-white shadow-primary-900/10'
                : 'border-gray-200 bg-white text-gray-700 hover:-translate-y-0.5 hover:border-primary-300 hover:text-primary-800 hover:shadow-md'
            }`}
          >
            <LayoutGrid aria-hidden="true" className="h-4 w-4" strokeWidth={1.8} />
            {tc('all')}
          </button>
          {categories.map(category => {
            const active = filters.category === category.slug;
            return (
              <button
                key={category.id}
                type="button"
                onClick={() => setFilter('category', category.slug)}
                aria-pressed={active}
                className={`group inline-flex h-11 items-center gap-2 rounded-xl border px-4 text-sm font-semibold shadow-sm transition-all ${
                  active
                    ? 'border-primary-700 bg-primary-700 text-white shadow-primary-900/10'
                    : 'border-gray-200 bg-white text-gray-700 hover:-translate-y-0.5 hover:border-primary-300 hover:text-primary-800 hover:shadow-md'
                }`}
              >
                <CategoryIcon
                  category={category}
                  className={`h-4 w-4 ${active ? 'text-white' : 'text-primary-600 transition-colors group-hover:text-primary-700'}`}
                />
                <span>{localizedCategory(category, locale)}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="mb-6 grid grid-cols-3 rounded-2xl border border-gray-200 bg-white p-1 shadow-sm">
        {[
          { value: '', label: locale === 'az' ? 'Hamısı' : locale === 'ru' ? 'Все' : 'All listings', Icon: LayoutGrid },
          { value: 'sell', label: locale === 'az' ? 'Satış elanları' : locale === 'ru' ? 'Продают' : 'For sale', Icon: Store },
          { value: 'buy', label: locale === 'az' ? 'Alış sorğuları' : locale === 'ru' ? 'Запросы' : 'Buy requests', Icon: ShoppingBasket },
        ].map(({ value, label, Icon }) => (
          <button
            key={value || 'all'}
            type="button"
            onClick={() => setFilter('type', value)}
            className={`flex min-h-11 items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-bold sm:text-sm ${filters.type === value ? 'bg-primary-700 text-white shadow-sm' : 'text-gray-600 hover:bg-gray-50'}`}
          >
            <Icon className="h-4 w-4" /> <span className="truncate">{label}</span>
          </button>
        ))}
      </div>

      {/* Products grid */}
      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {Array.from({ length: 10 }).map((_, i) => (
            <div key={i} className="card animate-pulse">
              <div className="aspect-square bg-gray-200" />
              <div className="p-3 space-y-2">
                <div className="h-3 bg-gray-200 rounded w-3/4" />
                <div className="h-4 bg-gray-200 rounded" />
                <div className="h-3 bg-gray-200 rounded w-1/2" />
              </div>
            </div>
          ))}
        </div>
      ) : productList.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <div className="text-5xl mb-3">🌾</div>
          <p className="text-lg">{t('noProducts')}</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {productList.map(p => <ProductCard key={p.id} product={p} />)}
        </div>
      )}

      {/* Pagination */}
      {pagination.pages > 1 && (
        <div className="flex justify-center gap-2 mt-8">
          {Array.from({ length: pagination.pages }, (_, i) => i + 1).map(p => (
            <button
              key={p}
              onClick={() => setFilters(prev => ({ ...prev, page: p }))}
              className={`w-9 h-9 rounded-xl text-sm font-medium transition-colors ${filters.page === p ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
            >
              {p}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
