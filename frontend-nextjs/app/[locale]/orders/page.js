'use client';
import { useState, useEffect } from 'react';
import { useLocale } from 'next-intl';
import Link from 'next/link';
import { orders as ordersApi } from '../../../lib/api';
import { useAuth } from '../../../context/AuthContext';
import { Package, ChevronRight } from 'lucide-react';

const statusColors = {
  pending: 'bg-yellow-100 text-yellow-700',
  processing: 'bg-blue-100 text-blue-700',
  shipped: 'bg-purple-100 text-purple-700',
  delivered: 'bg-green-100 text-green-700',
  cancelled: 'bg-red-100 text-red-700',
  refunded: 'bg-gray-100 text-gray-600',
};

export default function OrdersPage() {
  const locale = useLocale();
  const { user } = useAuth();
  const [orderList, setOrderList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');

  useEffect(() => {
    if (!user) return;
    ordersApi.list({ status: statusFilter || undefined })
      .then(r => setOrderList(r.data.orders))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user, statusFilter]);

  if (!user) return <div className="text-center py-16"><Link href={`/${locale}/login`} className="btn-primary">Login to view orders</Link></div>;

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold mb-6">My Orders</h1>

      {/* Status filter */}
      <div className="flex gap-2 flex-wrap mb-6">
        {['', 'pending', 'processing', 'shipped', 'delivered', 'cancelled'].map(s => (
          <button key={s} onClick={() => setStatusFilter(s)} className={`px-3 py-1.5 rounded-full text-sm capitalize transition-colors ${statusFilter === s ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
            {s || 'All'}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1,2,3].map(i => <div key={i} className="card p-4 h-20 animate-pulse bg-gray-100" />)}
        </div>
      ) : orderList.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <Package className="w-12 h-12 mx-auto mb-3" />
          <p>No orders yet</p>
          <Link href={`/${locale}/products`} className="btn-primary mt-4">Start Shopping</Link>
        </div>
      ) : (
        <div className="space-y-3">
          {orderList.map(order => (
            <Link key={order.id} href={`/${locale}/orders/${order.id}`} className="card p-4 hover:shadow-md transition-shadow flex items-center justify-between group">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-medium">{order.order_number}</span>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${statusColors[order.status] || 'bg-gray-100 text-gray-600'}`}>
                    {order.status}
                  </span>
                </div>
                <p className="text-sm text-gray-500">{new Date(order.created_at).toLocaleDateString()} · {order.item_count} item(s)</p>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-bold">₼{parseFloat(order.total).toFixed(2)}</span>
                <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-primary-600 transition-colors" />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
