'use client';

import { useEffect, useMemo, useState } from 'react';
import { useLocale } from 'next-intl';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, BarChart, Bar,
} from 'recharts';
import {
  AlertTriangle, ArrowLeft, BarChart3, Boxes, Package, ShoppingBag,
  TrendingUp,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { farmer as farmerApi } from '../../../../lib/api';
import { useAuth } from '../../../../context/AuthContext';

const text = {
  en: {
    title: 'Farm Analytics',
    subtitle: 'Revenue, orders, product categories and stock health.',
    dashboard: 'Dashboard',
    revenue: '12-month revenue',
    orders: 'Orders',
    categories: 'Categories',
    products: 'Products',
    monthly: 'Monthly performance',
    category: 'Revenue by category',
    lowStock: 'Low-stock products',
    healthyStock: 'All published products have healthy stock levels.',
    noSales: 'No paid sales data is available yet.',
  },
  az: {
    title: 'Ferma Analitikası',
    subtitle: 'Gəlir, sifarişlər, məhsul kateqoriyaları və stok vəziyyəti.',
    dashboard: 'İdarə paneli',
    revenue: '12 aylıq gəlir',
    orders: 'Sifarişlər',
    categories: 'Kateqoriyalar',
    products: 'Məhsullar',
    monthly: 'Aylıq nəticələr',
    category: 'Kateqoriya üzrə gəlir',
    lowStock: 'Az qalan məhsullar',
    healthyStock: 'Bütün aktiv məhsulların stok səviyyəsi normaldır.',
    noSales: 'Hələ ödənilmiş satış məlumatı yoxdur.',
  },
};

export default function FarmerAnalyticsPage() {
  const locale = useLocale();
  const copy = text[locale] || text.en;
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [data, setData] = useState({
    monthly: [],
    categoryBreakdown: [],
    lowStock: [],
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (authLoading) return;
    if (!user || !['farmer', 'admin'].includes(user.role)) {
      router.replace(`/${locale}/login`);
      return;
    }

    farmerApi.analytics()
      .then(({ data: response }) => {
        setData({
          monthly: Array.isArray(response?.monthly) ? response.monthly : [],
          categoryBreakdown: Array.isArray(response?.categoryBreakdown) ? response.categoryBreakdown : [],
          lowStock: Array.isArray(response?.lowStock) ? response.lowStock : [],
        });
      })
      .catch(() => toast.error('Failed to load farm analytics'))
      .finally(() => setLoading(false));
  }, [authLoading, user, router, locale]);

  const monthly = useMemo(() => data.monthly.map(item => ({
    ...item,
    label: new Date(item.month).toLocaleDateString(locale, { month: 'short', year: '2-digit' }),
    revenue: Number(item.revenue || 0),
    orders: Number(item.orders || 0),
  })), [data.monthly, locale]);

  const categories = useMemo(() => data.categoryBreakdown.map(item => ({
    ...item,
    revenue: Number(item.revenue || 0),
    products: Number(item.products || 0),
  })), [data.categoryBreakdown]);

  const totals = useMemo(() => ({
    revenue: monthly.reduce((sum, item) => sum + item.revenue, 0),
    orders: monthly.reduce((sum, item) => sum + item.orders, 0),
    categories: categories.length,
    products: categories.reduce((sum, item) => sum + item.products, 0),
  }), [monthly, categories]);

  if (authLoading || loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="h-9 w-56 bg-gray-200 rounded animate-pulse mb-8" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map(item => <div key={item} className="card h-24 animate-pulse bg-gray-100" />)}
        </div>
      </div>
    );
  }

  if (!user || !['farmer', 'admin'].includes(user.role)) return null;

  const cards = [
    { label: copy.revenue, value: `₼${totals.revenue.toFixed(2)}`, icon: TrendingUp, color: 'bg-green-100 text-green-700' },
    { label: copy.orders, value: totals.orders, icon: ShoppingBag, color: 'bg-blue-100 text-blue-700' },
    { label: copy.categories, value: totals.categories, icon: Boxes, color: 'bg-purple-100 text-purple-700' },
    { label: copy.products, value: totals.products, icon: Package, color: 'bg-orange-100 text-orange-700' },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <div className="flex items-center gap-2">
            <BarChart3 className="w-6 h-6 text-primary-700" />
            <h1 className="text-2xl font-bold text-gray-900">{copy.title}</h1>
          </div>
          <p className="text-sm text-gray-600 mt-1">{copy.subtitle}</p>
        </div>
        <Link href={`/${locale}/farmer`} className="btn-outline gap-2">
          <ArrowLeft className="w-4 h-4" /> {copy.dashboard}
        </Link>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {cards.map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="card p-5">
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${color}`}>
              <Icon className="w-4 h-4" />
            </div>
            <p className="text-2xl font-bold text-gray-900 mt-3">{value}</p>
            <p className="text-sm text-gray-600 mt-1">{label}</p>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-6 mb-6">
        <section className="card p-5">
          <h2 className="font-semibold text-gray-900 mb-5">{copy.monthly}</h2>
          {monthly.length === 0 ? (
            <p className="h-72 grid place-items-center text-sm text-gray-500">{copy.noSales}</p>
          ) : (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={monthly}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="label" tick={{ fill: '#4b5563', fontSize: 12 }} />
                  <YAxis tick={{ fill: '#4b5563', fontSize: 12 }} />
                  <Tooltip formatter={(value, name) => name === 'revenue' ? `₼${Number(value).toFixed(2)}` : value} />
                  <Line type="monotone" dataKey="revenue" stroke="#15803d" strokeWidth={3} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        <section className="card p-5">
          <h2 className="font-semibold text-gray-900 mb-5">{copy.category}</h2>
          {categories.length === 0 ? (
            <p className="h-72 grid place-items-center text-sm text-gray-500">{copy.noSales}</p>
          ) : (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categories}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="name" tick={{ fill: '#4b5563', fontSize: 11 }} interval={0} angle={-20} textAnchor="end" height={55} />
                  <YAxis tick={{ fill: '#4b5563', fontSize: 12 }} />
                  <Tooltip formatter={value => `₼${Number(value).toFixed(2)}`} />
                  <Bar dataKey="revenue" fill="#e8a020" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>
      </div>

      <section className="card p-5">
        <div className="flex items-center gap-2 mb-4">
          <AlertTriangle className="w-5 h-5 text-orange-600" />
          <h2 className="font-semibold text-gray-900">{copy.lowStock}</h2>
        </div>
        {data.lowStock.length === 0 ? (
          <p className="text-sm text-green-700 bg-green-50 border border-green-200 rounded-xl p-4">
            {copy.healthyStock}
          </p>
        ) : (
          <div className="divide-y divide-gray-100">
            {data.lowStock.map(product => (
              <div key={product.id} className="flex items-center justify-between py-3">
                <span className="font-medium text-gray-900">{product.name}</span>
                <span className="text-sm font-semibold text-orange-700">
                  {product.stock_quantity} {product.unit}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
