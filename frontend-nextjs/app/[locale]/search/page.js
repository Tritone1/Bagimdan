'use client';
import { useState, useEffect } from 'react';
import { useLocale } from 'next-intl';
import { useSearchParams, useRouter } from 'next/navigation';
import { search as searchApi } from '../../../lib/api';
import ProductCard from '../../../components/ProductCard';
import { Search } from 'lucide-react';

const copy = {
  en: { placeholder: 'Search for products...', results: 'Results for', found: 'found', empty: 'No results found for' },
  az: { placeholder: 'Məhsul axtar...', results: 'Axtarış nəticələri:', found: 'tapıldı', empty: 'Nəticə tapılmadı:' },
  ru: { placeholder: 'Поиск продуктов...', results: 'Результаты для', found: 'найдено', empty: 'Ничего не найдено для' },
};

export default function SearchPage() {
  const locale = useLocale();
  const text = copy[locale] || copy.en;
  const searchParams = useSearchParams();
  const router = useRouter();
  const q = searchParams.get('q') || '';
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [total, setTotal] = useState(0);
  const [query, setQuery] = useState(q);

  useEffect(() => {
    if (!q) return;
    setLoading(true);
    searchApi.query({ q, limit: 20 })
      .then(r => { setResults(r.data.results); setTotal(r.data.total); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [q]);

  const handleSearch = (e) => {
    e.preventDefault();
    if (query.trim()) router.push(`/${locale}/search?q=${encodeURIComponent(query)}`);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <form onSubmit={handleSearch} className="relative max-w-lg mb-8">
        <Search className="absolute left-3 top-2.5 w-5 h-5 text-gray-400" />
        <input
          value={query}
          onChange={e => setQuery(e.target.value)}
          className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 focus:border-primary-400 focus:ring-1 focus:ring-primary-400"
          placeholder={text.placeholder}
        />
      </form>

      {q && <h1 className="text-xl font-bold mb-2">{text.results} &quot;{q}&quot; <span className="text-gray-400 font-normal text-base">({total} {text.found})</span></h1>}

      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {[1,2,3,4,5].map(i => <div key={i} className="card animate-pulse aspect-square" />)}
        </div>
      ) : results.length === 0 && q ? (
        <div className="text-center py-16 text-gray-400">
          <Search className="w-12 h-12 mx-auto mb-3" />
          <p>{text.empty} &quot;{q}&quot;</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {results.map(p => <ProductCard key={p.id} product={p} />)}
        </div>
      )}
    </div>
  );
}
