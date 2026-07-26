'use client';
import { useState, useEffect } from 'react';
import { useLocale } from 'next-intl';
import { useRouter } from 'next/navigation';
import { farmer as farmerApi } from '../../../../lib/api';
import api from '../../../../lib/api';
import { useAuth } from '../../../../context/AuthContext';
import toast from 'react-hot-toast';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export default function FarmerOrdersPage() {
  const locale = useLocale();
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (authLoading) return;
    if (!user || !['farmer', 'admin'].includes(user.role)) {
      setLoading(false);
      router.replace(`/${locale}/login`);
      return;
    }
    farmerApi.orders()
      .then(({ data }) => {
        const nextOrders = Array.isArray(data) ? data : data?.orders;
        setOrders(Array.isArray(nextOrders) ? nextOrders : []);
      })
      .catch(() => {
        setOrders([]);
        toast.error('Failed to load orders');
      })
      .finally(() => setLoading(false));
  }, [authLoading, user, router, locale]);

  const updateStatus = async (orderId, status) => {
    try {
      await api.put(`/api/orders/${orderId}/status`, { status });
      toast.success('Order updated');
      setOrders(prev => (Array.isArray(prev) ? prev : []).map(
        o => o.id === orderId ? { ...o, status } : o
      ));
    } catch {
      toast.error('Failed to update order');
    }
  };

  const statusColors = {
    pending: 'bg-yellow-100 text-yellow-700',
    processing: 'bg-blue-100 text-blue-700',
    shipped: 'bg-indigo-100 text-indigo-700',
    delivered: 'bg-green-100 text-green-700',
    cancelled: 'bg-red-100 text-red-700',
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">My Orders</h1>
          <p className="text-sm text-gray-600 mt-1">Manage orders containing products from your farm.</p>
        </div>
        <Link href={`/${locale}/farmer`} className="btn-outline gap-2">
          <ArrowLeft className="w-4 h-4" /> Dashboard
        </Link>
      </div>

      {authLoading || loading ? (
        <div className="space-y-2">{[1,2,3].map(i => <div key={i} className="card h-14 animate-pulse" />)}</div>
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Order #</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Customer</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Total</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Status</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Update</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {orders.map(o => (
                <tr key={o.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-mono text-xs">{o.order_number}</td>
                  <td className="px-4 py-3">{o.customer_name}</td>
                  <td className="px-4 py-3 font-medium">₼{Number(o.total ?? o.total_amount ?? 0).toFixed(2)}</td>
                  <td className="px-4 py-3">
                    <span className={`text-xs px-2 py-0.5 rounded-full capitalize ${statusColors[o.status] || 'bg-gray-100 text-gray-500'}`}>{o.status}</span>
                  </td>
                  <td className="px-4 py-3">
                    {o.status !== 'delivered' && o.status !== 'cancelled' && (
                      <select
                        value={o.status}
                        onChange={e => updateStatus(o.id, e.target.value)}
                        className="text-xs border border-gray-300 bg-white text-gray-900 rounded-lg px-2 py-1 focus:outline-none"
                      >
                        {['pending', 'processing', 'shipped', 'delivered'].map(s => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    )}
                  </td>
                  <td className="px-4 py-3 text-gray-500">{new Date(o.created_at).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {orders.length === 0 && <p className="text-center py-8 text-gray-400 text-sm">No orders yet</p>}
        </div>
      )}
    </div>
  );
}
