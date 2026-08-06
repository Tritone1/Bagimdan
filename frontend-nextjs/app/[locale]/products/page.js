'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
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
  LoaderCircle,
  Milk,
  Package,
  Search,
  ShoppingBasket,
  Sprout,
  Store,
  Wheat,
  X,
} from 'lucide-react';
import ProductCard from '../../../components/ProductCard';
import { categories as categoriesApi, products as productsApi } from '../../../lib/api';
import { localizedCategory } from '../../../lib/localization';

const configuredPageSize = Number.parseInt(process.env.NEXT_PUBLIC_LISTINGS_PAGE_SIZE || '20', 10);
const PAGE_SIZE = Number.isInteger(configuredPageSize) && configuredPageSize > 0
  ? Math.min(configuredPageSize, 50)
  : 20;

const copy = {
  en: {
    eyebrow: 'Agricultural marketplace', search: 'What farm product are you looking for?', searchButton: 'Search',
    allListings: 'All listings', forSale: 'For sale', buyRequests: 'Buy requests', newest: 'Newest first',
    saleMode: 'Selling format', allModes: 'All formats', retail: 'Retail', wholesale: 'Wholesale', both: 'Retail + wholesale',
    results: 'listings', activeFilters: 'Filters', endTitle: 'You have reached the end',
  },
  az: {
    eyebrow: 'Kənd təsərrüfatı bazarı', search: 'Hansı kənd təsərrüfatı məhsulunu axtarırsınız?', searchButton: 'Tap',
    allListings: 'Bütün elanlar', forSale: 'Satış elanları', buyRequests: 'Alış sorğuları', newest: 'Ən yenilər',
    saleMode: 'Satış forması', allModes: 'Bütün satış formaları', retail: 'Pərakəndə', wholesale: 'Topdan', both: 'Pərakəndə + topdan',
    results: 'elan', activeFilters: 'Filtrlər', endTitle: 'Bütün elanlara baxdınız',
  },
  ru: {
    eyebrow: 'Сельскохозяйственный рынок', search: 'Какой фермерский продукт вы ищете?', searchButton: 'Найти',
    allListings: 'Все объявления', forSale: 'Продают', buyRequests: 'Запросы на покупку', newest: 'Сначала новые',
    saleMode: 'Формат продажи', allModes: 'Все форматы', retail: 'Розница', wholesale: 'Опт', both: 'Розница + опт',
    results: 'объявлений', activeFilters: 'Фильтры', endTitle: 'Вы просмотрели все объявления',
  },
};

const categoryIcons = {
  fruits: Apple, apple: Apple, vegetables: Carrot, carrot: Carrot, dairy: Milk, milk: Milk,
  eggs: Egg, egg: Egg, honey: Hexagon, 'meat-poultry': Beef, meat: Beef,
  'grains-legumes': Wheat, grains: Wheat, wheat: Wheat, herbs: Leaf, leaf: Leaf,
  'seeds-seedlings': Sprout, sprout: Sprout, 'farm-preserves': CookingPot, jar: CookingPot,
};

function CategoryIcon({ category, className }) {
  const Icon = categoryIcons[category.slug] || categoryIcons[category.icon] || Package;
  return <Icon aria-hidden="true" className={className} strokeWidth={1.8} />;
}

export default function ProductsPage() {
  const locale = useLocale();
  const text = copy[locale] || copy.en;
  const t = useTranslations('products');
  const searchParams = useSearchParams();
  const urlSearch = searchParams.get('search') || '';

  const [productList, setProductList] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState(false);
  const [pagination, setPagination] = useState({ total: 0, page: 1, pages: 1 });
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [searchDraft, setSearchDraft] = useState(urlSearch);
  const [filters, setFilters] = useState({
    search: urlSearch,
    category: searchParams.get('category') || '',
    type: searchParams.get('type') || '',
    sale_mode: searchParams.get('sale_mode') || '',
    min_price: searchParams.get('min_price') || '',
    max_price: searchParams.get('max_price') || '',
    is_organic: searchParams.get('is_organic') || '',
    is_seasonal: searchParams.get('is_seasonal') || '',
    sort: searchParams.get('sort') || 'created_at',
    order: searchParams.get('order') || 'DESC',
  });
  const loadMoreRef = useRef(null);
  const requestVersionRef = useRef(0);

  useEffect(() => {
    categoriesApi.list().then(response => setCategories(response.data)).catch(() => {});
  }, []);

  useEffect(() => {
    setSearchDraft(urlSearch);
    setFilters(current => current.search === urlSearch ? current : { ...current, search: urlSearch });
  }, [urlSearch]);

  const fetchProducts = useCallback(async (page = 1, append = false) => {
    const requestVersion = ++requestVersionRef.current;
    if (append) {
      setLoadingMore(true);
      setLoadMoreError(false);
    } else {
      setLoading(true);
      setLoadMoreError(false);
    }

    try {
      const params = Object.fromEntries(Object.entries(filters).filter(([, value]) => value !== '' && value !== null));
      const { data } = await productsApi.list({ ...params, page, limit: PAGE_SIZE });
      if (requestVersion !== requestVersionRef.current) return;

      setProductList(previousProducts => {
        if (!append) return data.products;
        const existingIds = new Set(previousProducts.map(product => product.id));
        return [...previousProducts, ...data.products.filter(product => !existingIds.has(product.id))];
      });
      setPagination(data.pagination);
    } catch {
      if (requestVersion !== requestVersionRef.current) return;
      if (append) setLoadMoreError(true);
      else {
        setProductList([]);
        setPagination({ total: 0, page: 1, pages: 1 });
      }
    } finally {
      if (requestVersion === requestVersionRef.current) {
        setLoading(false);
        setLoadingMore(false);
      }
    }
  }, [filters]);

  useEffect(() => {
    setProductList([]);
    setPagination({ total: 0, page: 1, pages: 1 });
    fetchProducts(1, false);
  }, [fetchProducts]);

  const hasMore = pagination.page < pagination.pages;
  const loadNextPage = useCallback(() => {
    if (loading || loadingMore || !hasMore) return;
    fetchProducts(pagination.page + 1, true);
  }, [fetchProducts, hasMore, loading, loadingMore, pagination.page]);

  useEffect(() => {
    const target = loadMoreRef.current;
    if (!target || loading || loadingMore || loadMoreError || !hasMore || typeof IntersectionObserver === 'undefined') return undefined;
    const observer = new IntersectionObserver(entries => {
      if (entries[0]?.isIntersecting) loadNextPage();
    }, { rootMargin: '600px 0px' });
    observer.observe(target);
    return () => observer.disconnect();
  }, [hasMore, loadMoreError, loadNextPage, loading, loadingMore]);

  const setFilter = (key, value) => setFilters(current => ({ ...current, [key]: value }));
  const clearFilters = () => {
    setSearchDraft('');
    setFilters({ search: '', category: '', type: '', sale_mode: '', min_price: '', max_price: '', is_organic: '', is_seasonal: '', sort: 'created_at', order: 'DESC' });
  };
  const submitSearch = event => {
    event.preventDefault();
    setFilter('search', searchDraft.trim());
  };

  const listingTypes = [
    { value: '', label: text.allListings, Icon: LayoutGrid },
    { value: 'sell', label: text.forSale, Icon: Store },
    { value: 'buy', label: text.buyRequests, Icon: ShoppingBasket },
  ];

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-6 sm:px-6 lg:py-8">
      <section className="mb-5 overflow-hidden rounded-2xl border border-[#ccd8cd] bg-[#e6eee6] shadow-sm">
        <div className="border-b border-[#cfdacf] px-4 py-5 sm:px-6">
          <p className="mb-1 text-xs font-extrabold uppercase tracking-[0.16em] text-[#35634e]">{text.eyebrow}</p>
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h1 className="text-2xl font-black tracking-[-0.025em] text-[#173f35] sm:text-3xl">{t('title')}</h1>
              <p className="mt-1 text-sm text-[#7d8695]">{pagination.total} {text.results}</p>
            </div>

            <form onSubmit={submitSearch} className="flex w-full max-w-2xl gap-2">
              <label className="relative min-w-0 flex-1">
                <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#9299a6]" />
                <input
                  type="search"
                  value={searchDraft}
                  onChange={event => setSearchDraft(event.target.value)}
                  placeholder={text.search}
                  className="h-12 w-full rounded-xl border border-[#c7d1c7] bg-[#fffefa] pl-12 pr-4 text-sm text-[#25342f] outline-none transition focus:border-[#173f35] focus:ring-2 focus:ring-[#173f35]/10"
                />
              </label>
              <button type="submit" className="h-12 shrink-0 rounded-xl bg-[#173f35] px-5 text-sm font-extrabold text-white shadow-sm transition hover:bg-[#0f3129]">{text.searchButton}</button>
            </form>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-1 p-1.5 sm:flex sm:gap-2 sm:p-3">
          {listingTypes.map(({ value, label, Icon }) => (
            <button
              key={value || 'all'}
              type="button"
              onClick={() => setFilter('type', value)}
              className={`flex min-h-10 items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-extrabold transition sm:text-sm ${filters.type === value ? 'bg-[#e6b857] text-[#173f35]' : 'text-[#54665e] hover:bg-white/55 hover:text-[#173f35]'}`}
            >
              <Icon className="h-4 w-4" /><span className="truncate">{label}</span>
            </button>
          ))}
        </div>
      </section>

      <div className="-mx-4 mb-5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
        <div className="flex min-w-max items-center gap-2">
          <button type="button" onClick={() => setFilter('category', '')} className={`inline-flex h-10 items-center gap-2 rounded-xl border px-3.5 text-sm font-bold transition ${!filters.category ? 'border-[#173f35] bg-[#173f35] text-white' : 'border-[#d5dbd2] bg-[#fffefa] text-[#526159] hover:border-[#8fa397]'}`}>
            <LayoutGrid className="h-4 w-4" /> {text.allListings}
          </button>
          {categories.map(category => {
            const active = filters.category === category.slug;
            return (
              <button key={category.id} type="button" onClick={() => setFilter('category', category.slug)} className={`inline-flex h-10 items-center gap-2 rounded-xl border px-3.5 text-sm font-bold transition ${active ? 'border-[#173f35] bg-[#173f35] text-white' : 'border-[#d5dbd2] bg-[#fffefa] text-[#526159] hover:border-[#8fa397]'}`}>
                <CategoryIcon category={category} className="h-4 w-4" />
                {localizedCategory(category, locale)}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm font-bold text-[#4f5968]">{pagination.total} {text.results}</p>
        <div className="flex items-center gap-2">
          <select value={`${filters.sort}-${filters.order}`} onChange={event => { const [sort, order] = event.target.value.split('-'); setFilters(current => ({ ...current, sort, order })); }} className="h-10 rounded-xl border border-[#dfe3e9] bg-white px-3 text-sm font-semibold text-[#4f5968] focus:border-[#238b45] focus:ring-[#238b45]">
            <option value="created_at-DESC">{text.newest}</option>
            <option value="price-ASC">{t('sortPriceAsc')}</option>
            <option value="price-DESC">{t('sortPriceDesc')}</option>
            <option value="rating-DESC">{t('sortRating')}</option>
          </select>
          <button type="button" onClick={() => setFiltersOpen(open => !open)} className={`inline-flex h-10 items-center gap-2 rounded-xl border px-3.5 text-sm font-bold transition ${filtersOpen ? 'border-[#173f35] bg-[#dfe9df] text-[#173f35]' : 'border-[#d5dbd2] bg-[#fffefa] text-[#4f5f57] hover:border-[#8fa397]'}`}>
            <Filter className="h-4 w-4" /> {text.activeFilters}
          </button>
        </div>
      </div>

      {filtersOpen && (
        <section className="mb-6 rounded-2xl border border-[#d5dbd2] bg-[#fffefa] p-4 shadow-sm sm:p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-extrabold text-[#212c3a]">{t('filters')}</h2>
            <button type="button" onClick={clearFilters} className="inline-flex items-center gap-1 text-sm font-semibold text-[#7d8695] hover:text-red-600"><X className="h-4 w-4" /> {t('clearAll')}</button>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <FilterSelect label={t('category')} value={filters.category} onChange={value => setFilter('category', value)}>
              <option value="">{t('allCategories')}</option>
              {categories.map(category => <option key={category.id} value={category.slug}>{localizedCategory(category, locale)}</option>)}
            </FilterSelect>
            <FilterSelect label={text.saleMode} value={filters.sale_mode} onChange={value => setFilter('sale_mode', value)}>
              <option value="">{text.allModes}</option>
              <option value="retail">{text.retail}</option>
              <option value="wholesale">{text.wholesale}</option>
              <option value="both">{text.both}</option>
            </FilterSelect>
            <FilterInput label={t('minPrice')} value={filters.min_price} onChange={value => setFilter('min_price', value)} placeholder="0" />
            <FilterInput label={t('maxPrice')} value={filters.max_price} onChange={value => setFilter('max_price', value)} placeholder="1000" />
            <div className="flex flex-col justify-end gap-2 pb-1">
              <CheckFilter checked={filters.is_organic === 'true'} onChange={checked => setFilter('is_organic', checked ? 'true' : '')}>{t('organic')} {t('only')}</CheckFilter>
              <CheckFilter checked={filters.is_seasonal === 'true'} onChange={checked => setFilter('is_seasonal', checked ? 'true' : '')}>{t('seasonal')} {t('only')}</CheckFilter>
            </div>
          </div>
        </section>
      )}

      {loading ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 lg:gap-4">
          {Array.from({ length: 10 }).map((_, index) => (
            <div key={index} className="overflow-hidden rounded-xl border border-[#e7e9ee] bg-white animate-pulse">
              <div className="aspect-[4/3] bg-[#e7e9ee]" />
              <div className="space-y-2 p-3"><div className="h-5 w-1/2 rounded bg-[#e7e9ee]" /><div className="h-4 rounded bg-[#eceef2]" /><div className="h-3 w-2/3 rounded bg-[#eceef2]" /></div>
            </div>
          ))}
        </div>
      ) : productList.length === 0 ? (
        <div className="rounded-2xl border border-[#e7e9ee] bg-white py-20 text-center text-[#8d94a3]"><div className="mb-3 text-5xl">🌾</div><p className="text-lg font-bold text-[#4f5968]">{t('noProducts')}</p></div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 lg:gap-4">
          {productList.map(product => <ProductCard key={product.id} product={product} />)}
        </div>
      )}

      {!loading && productList.length > 0 && (
        <div ref={loadMoreRef} className="mt-8 flex min-h-20 flex-col items-center justify-center gap-3" aria-live="polite">
          {loadingMore && <p className="inline-flex items-center gap-2 text-sm font-semibold text-[#5f7067]"><LoaderCircle className="h-5 w-5 animate-spin text-[#173f35]" /> {t('loadingMore')}</p>}
          {loadMoreError && hasMore && <><p className="text-sm text-red-700">{t('loadMoreError')}</p><button type="button" onClick={loadNextPage} className="rounded-xl border border-[#173f35] px-4 py-2 text-sm font-bold text-[#173f35]">{t('tryAgain')}</button></>}
          {!loadingMore && !loadMoreError && hasMore && <button type="button" onClick={loadNextPage} className="rounded-xl border border-[#d2d9d0] bg-[#fffefa] px-5 py-2.5 text-sm font-bold text-[#4f5f57] hover:border-[#173f35] hover:text-[#173f35]">{t('loadMore')}</button>}
          {!hasMore && <div className="text-center"><p className="text-sm font-bold text-[#4f5968]">{text.endTitle}</p><p className="mt-1 text-xs text-[#9299a6]">{t('allLoaded', { count: productList.length })}</p></div>}
        </div>
      )}
    </div>
  );
}

function FilterSelect({ label, value, onChange, children }) {
  return <label className="block text-xs font-bold text-[#65736c]">{label}<select value={value} onChange={event => onChange(event.target.value)} className="mt-1.5 h-11 w-full rounded-xl border-[#d4dbd1] bg-[#fffefa] text-sm text-[#33443c] focus:border-[#173f35] focus:ring-[#173f35]">{children}</select></label>;
}

function FilterInput({ label, value, onChange, placeholder }) {
  return <label className="block text-xs font-bold text-[#65736c]">{label}<input type="number" value={value} onChange={event => onChange(event.target.value)} placeholder={placeholder} className="mt-1.5 h-11 w-full rounded-xl border-[#d4dbd1] bg-[#fffefa] text-sm text-[#33443c] focus:border-[#173f35] focus:ring-[#173f35]" /></label>;
}

function CheckFilter({ checked, onChange, children }) {
  return <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-[#4f5f57]"><input type="checkbox" checked={checked} onChange={event => onChange(event.target.checked)} className="rounded border-[#cbd3c9] text-[#173f35] focus:ring-[#173f35]" />{children}</label>;
}
