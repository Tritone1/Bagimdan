'use client';
import { useState, useEffect } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { farmer as farmerApi, products as productsApi, mediaUrl } from '../../../lib/api';
import { useAuth } from '../../../context/AuthContext';
import {
  LayoutDashboard, Package, ShoppingBag, BarChart2,
  Plus, TrendingUp, Users, DollarSign, AlertTriangle
} from 'lucide-react';
import toast from 'react-hot-toast';

export default function FarmerDashboardPage() {
  const locale = useLocale();
  const t = useTranslations('farmer');
  const { user } = useAuth();
  const router = useRouter();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    if (user.role !== 'farmer' && user.role !== 'admin') {
      router.push(`/${locale}`);
      return;
    }
    farmerApi.dashboard()
      .then(r => setData(r.data))
      .catch(() => toast.error('Failed to load dashboard'))
      .finally(() => setLoading(false));
  }, [user, router, locale]);

  if (!user || (user.role !== 'farmer' && user.role !== 'admin')) return null;

  const stats = data?.stats;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{t('dashboard')}</h1>
          <p className="text-gray-500 text-sm">{data?.profile?.farm_name}</p>
        </div>
        <Link href={`/${locale}/farmer/products/new`} className="btn-primary flex items-center gap-2">
          <Plus className="w-4 h-4" /> {t('addProduct')}
        </Link>
      </div>

      {/* Nav */}
      <div className="flex gap-2 mb-8 border-b border-gray-200 pb-4 overflow-x-auto">
        {[
          { href: `/farmer`, label: t('dashboard'), icon: LayoutDashboard },
          { href: `/farmer/products`, label: t('myProducts'), icon: Package },
          { href: `/farmer/orders`, label: t('myOrders'), icon: ShoppingBag },
          { href: `/farmer/analytics`, label: t('analytics'), icon: BarChart2 },
          { href: `/farmer/profile`, label: t('farmProfile'), icon: Users },
        ].map(({ href, label, icon: Icon }) => (
          <Link key={href} href={`/${locale}${href}`} className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium text-gray-600 hover:bg-gray-100 transition-colors whitespace-nowrap">
            <Icon className="w-4 h-4" /> {label}
          </Link>
        ))}
      </div>

      {/* Stats */}
      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {[1,2,3,4].map(i => <div key={i} className="card p-5 h-24 animate-pulse bg-gray-100" />)}
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {[
            { label: t('totalRevenue'), value: `₼${parseFloat(stats?.total_revenue || 0).toFixed(2)}`, icon: DollarSign, color: 'text-green-600 bg-green-100' },
            { label: t('totalOrders'), value: stats?.total_orders || 0, icon: ShoppingBag, color: 'text-blue-600 bg-blue-100' },
            { label: t('totalProducts'), value: stats?.total_products || 0, icon: Package, color: 'text-purple-600 bg-purple-100' },
            { label: t('totalCustomers'), value: stats?.total_customers || 0, icon: Users, color: 'text-orange-600 bg-orange-100' },
          ].map(({ label, value, icon: Icon, color }) => (
            <div key={label} className="card p-5">
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm text-gray-500">{label}</span>
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${color}`}>
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <p className="text-2xl font-bold text-gray-900">{value}</p>
            </div>
          ))}
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-6">
        {/* Recent Orders */}
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold">{t('recentOrders')}</h2>
            <Link href={`/${locale}/farmer/orders`} className="text-xs text-primary-600 hover:underline">View all</Link>
          </div>
          {data?.recentOrders?.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-6">No orders yet</p>
          ) : (
            <div className="space-y-3">
              {data?.recentOrders?.map(order => (
                <div key={order.order_number} className="flex items-center justify-between text-sm">
                  <div>
                    <p className="font-medium">{order.order_number}</p>
                    <p className="text-xs text-gray-500">{order.customer_name}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-medium">₼{parseFloat(order.total).toFixed(2)}</p>
                    <span className={`text-xs px-2 py-0.5 rounded-full ${order.status === 'delivered' ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'}`}>
                      {order.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Low stock */}
        <div className="card p-5">
          <div className="flex items-center gap-2 mb-4">
            <AlertTriangle className="w-4 h-4 text-orange-500" />
            <h2 className="font-semibold">{t('lowStock')}</h2>
          </div>
          {data?.profile?.is_verified === false && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-sm text-amber-800 mb-3">
              Your farm is pending verification. You can add products but they won&apos;t be visible until verified.
            </div>
          )}
          {/* Top products */}
          {data?.topProducts?.length > 0 && (
            <div className="space-y-3">
              {data.topProducts.map(p => (
                <div key={p.id} className="flex items-center gap-3 text-sm">
                  <div className="w-8 h-8 rounded-lg bg-gray-100 flex items-center justify-center text-base overflow-hidden">
                    {p.image_url ? <img src={mediaUrl(p.image_url)} alt={p.name} className="w-full h-full object-cover" /> : '🌾'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{p.name}</p>
                    <p className="text-xs text-gray-500">{p.units_sold} sold</p>
                  </div>
                  <p className="font-medium text-primary-700">₼{parseFloat(p.revenue).toFixed(2)}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
