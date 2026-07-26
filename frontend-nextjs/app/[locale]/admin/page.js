'use client';
import { useState, useEffect } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { admin as adminApi } from '../../../lib/api';
import { useAuth } from '../../../context/AuthContext';
import {
  LayoutDashboard, Users, ShoppingBag, Package, Tag,
  BarChart2, MapPin, CheckCircle2, XCircle, TrendingUp
} from 'lucide-react';
import toast from 'react-hot-toast';

export default function AdminDashboardPage() {
  const locale = useLocale();
  const t = useTranslations('admin');
  const { user } = useAuth();
  const router = useRouter();
  const [stats, setStats] = useState(null);
  const [pendingFarmers, setPendingFarmers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    if (user.role !== 'admin') { router.push(`/${locale}`); return; }

    Promise.all([
      adminApi.stats(),
      adminApi.farmers({ verified: 'false' }),
    ]).then(([sRes, fRes]) => {
      setStats(sRes.data);
      setPendingFarmers(fRes.data.slice(0, 5));
    }).catch(() => {})
      .finally(() => setLoading(false));
  }, [user, router, locale]);

  const handleVerify = async (userId) => {
    try {
      await adminApi.verifyFarmer(userId);
      toast.success('Farmer verified!');
      setPendingFarmers(prev => prev.filter(f => f.user_id !== userId));
    } catch {
      toast.error('Failed to verify farmer');
    }
  };

  if (!user || user.role !== 'admin') return null;

  const platform = stats?.platform;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-2xl font-bold mb-6">{t('dashboard')}</h1>

      {/* Admin Nav */}
      <div className="flex gap-2 mb-8 border-b border-gray-200 pb-4 overflow-x-auto">
        {[
          { href: '/admin', label: t('dashboard'), icon: LayoutDashboard },
          { href: '/admin/users', label: t('users'), icon: Users },
          { href: '/admin/farmers', label: t('farmers'), icon: CheckCircle2 },
          { href: '/admin/orders', label: t('orders'), icon: ShoppingBag },
          { href: '/admin/products', label: t('products'), icon: Package },
          { href: '/admin/coupons', label: t('coupons'), icon: Tag },
          { href: '/admin/analytics', label: t('analytics'), icon: BarChart2 },
        ].map(({ href, label, icon: Icon }) => (
          <Link key={href} href={`/${locale}${href}`} className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium text-gray-600 hover:bg-gray-100 transition-colors whitespace-nowrap">
            <Icon className="w-4 h-4" /> {label}
          </Link>
        ))}
      </div>

      {/* Stats */}
      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
          {[1,2,3,4,5,6].map(i => <div key={i} className="card p-4 h-20 animate-pulse bg-gray-100" />)}
        </div>
      ) : platform && (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
          {[
            { label: 'Buyers', value: platform.buyers },
            { label: 'Farmers', value: platform.farmers },
            { label: 'Verified Farms', value: platform.verified_farmers },
            { label: 'Products', value: platform.active_products },
            { label: 'Total Orders', value: platform.total_orders },
            { label: 'Revenue', value: `₼${parseFloat(platform.total_revenue).toFixed(0)}` },
          ].map(({ label, value }) => (
            <div key={label} className="card p-4 text-center">
              <p className="text-xl font-bold text-gray-900">{value}</p>
              <p className="text-xs text-gray-500 mt-0.5">{label}</p>
            </div>
          ))}
        </div>
      )}

      {/* Orders by status */}
      {stats?.ordersByStatus && (
        <div className="card p-5 mb-6">
          <h2 className="font-semibold mb-4">Orders by Status</h2>
          <div className="flex flex-wrap gap-3">
            {stats.ordersByStatus.map(s => (
              <div key={s.status} className="px-4 py-2 bg-gray-50 rounded-xl text-sm">
                <span className="capitalize font-medium">{s.status}</span>
                <span className="ml-2 text-gray-500">({s.count})</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Pending farmer verification */}
      {pendingFarmers.length > 0 && (
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold">{t('pendingVerification')}</h2>
            <Link href={`/${locale}/admin/farmers`} className="text-xs text-primary-600 hover:underline">View all</Link>
          </div>
          <div className="space-y-3">
            {pendingFarmers.map(f => (
              <div key={f.user_id} className="flex items-center justify-between border border-gray-100 rounded-xl p-3">
                <div>
                  <p className="font-medium">{f.farm_name}</p>
                  <p className="text-xs text-gray-500">{f.email} · {f.farm_location}</p>
                </div>
                <button onClick={() => handleVerify(f.user_id)} className="flex items-center gap-1 text-sm text-primary-600 hover:text-primary-700 font-medium">
                  <CheckCircle2 className="w-4 h-4" /> {t('verify')}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
