'use client';
import { useState, useEffect } from 'react';
import { useLocale } from 'next-intl';
import { orders as ordersApi, tracking as trackingApi } from '../../../../lib/api';
import { useAuth } from '../../../../context/AuthContext';
import { CheckCircle2, Circle, Truck, Package, Home } from 'lucide-react';
import toast from 'react-hot-toast';

const statusColors = {
  pending: 'bg-yellow-100 text-yellow-700',
  processing: 'bg-blue-100 text-blue-700',
  shipped: 'bg-purple-100 text-purple-700',
  delivered: 'bg-green-100 text-green-700',
  cancelled: 'bg-red-100 text-red-700',
};

export default function OrderDetailPage({ params }) {
  const locale = useLocale();
  const { user } = useAuth();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    if (!user) return;
    ordersApi.get(params.id)
      .then(r => setOrder(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [params.id, user]);

  const handleCancel = async () => {
    if (!confirm('Are you sure you want to cancel this order?')) return;
    setCancelling(true);
    try {
      await ordersApi.cancel(order.id);
      toast.success('Order cancelled');
      setOrder(o => ({ ...o, status: 'cancelled' }));
    } catch (err) {
      toast.error(err.response?.data?.error || 'Cannot cancel order');
    } finally {
      setCancelling(false);
    }
  };

  if (loading) return <div className="text-center py-16">Loading...</div>;
  if (!order) return <div className="text-center py-16 text-gray-400">Order not found</div>;

  const timeline = [
    { status: 'pending', label: 'Order Placed', icon: CheckCircle2 },
    { status: 'processing', label: 'Being Prepared', icon: Package },
    { status: 'shipped', label: 'Out for Delivery', icon: Truck },
    { status: 'delivered', label: 'Delivered', icon: Home },
  ];
  const statusOrder = ['pending', 'processing', 'shipped', 'delivered'];
  const currentIdx = statusOrder.indexOf(order.status);

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">{order.order_number}</h1>
          <p className="text-sm text-gray-500">{new Date(order.created_at).toLocaleDateString()}</p>
        </div>
        <span className={`px-3 py-1.5 rounded-full text-sm font-medium ${statusColors[order.status] || 'bg-gray-100 text-gray-600'}`}>
          {order.status}
        </span>
      </div>

      {/* Timeline */}
      {!['cancelled', 'refunded'].includes(order.status) && (
        <div className="card p-5 mb-5">
          <div className="flex items-center justify-between relative">
            <div className="absolute top-4 left-8 right-8 h-0.5 bg-gray-200 z-0" />
            {timeline.map((step, i) => {
              const done = i <= currentIdx;
              return (
                <div key={step.status} className="flex flex-col items-center z-10">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center ${done ? 'bg-primary-600 text-white' : 'bg-gray-200 text-gray-400'}`}>
                    <step.icon className="w-4 h-4" />
                  </div>
                  <span className={`text-xs mt-2 text-center ${done ? 'text-primary-600 font-medium' : 'text-gray-400'}`}>{step.label}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Order items */}
      <div className="card p-5 mb-4">
        <h2 className="font-semibold mb-3">Items</h2>
        <div className="space-y-3">
          {order.items?.map((item, i) => (
            <div key={i} className="flex items-center justify-between text-sm">
              <div>
                <span className="font-medium">{item.product_name}</span>
                {item.farm_name && <span className="text-gray-500 ml-1">({item.farm_name})</span>}
              </div>
              <div className="text-gray-600">×{item.quantity} · ₼{parseFloat(item.total).toFixed(2)}</div>
            </div>
          ))}
        </div>
        <div className="border-t border-gray-100 mt-3 pt-3 space-y-1 text-sm">
          <div className="flex justify-between text-gray-600"><span>Subtotal</span><span>₼{parseFloat(order.subtotal).toFixed(2)}</span></div>
          {parseFloat(order.discount) > 0 && <div className="flex justify-between text-primary-600"><span>Discount</span><span>-₼{parseFloat(order.discount).toFixed(2)}</span></div>}
          <div className="flex justify-between text-gray-600"><span>Shipping</span><span>{parseFloat(order.shipping_cost) === 0 ? 'Free' : `₼${parseFloat(order.shipping_cost).toFixed(2)}`}</span></div>
          <div className="flex justify-between font-bold text-base pt-1 border-t border-gray-100"><span>Total</span><span>₼{parseFloat(order.total).toFixed(2)}</span></div>
        </div>
      </div>

      {/* Shipping address */}
      {order.shipping_address && (
        <div className="card p-4 mb-4 text-sm">
          <h3 className="font-semibold mb-2">Shipping Address</h3>
          <p className="text-gray-600">{order.shipping_address.first_name} {order.shipping_address.last_name}</p>
          <p className="text-gray-600">{order.shipping_address.address}, {order.shipping_address.city}</p>
        </div>
      )}

      {/* Cancel button */}
      {['pending', 'processing'].includes(order.status) && (
        <button onClick={handleCancel} disabled={cancelling} className="text-sm text-red-500 hover:text-red-700 transition-colors">
          {cancelling ? 'Cancelling...' : 'Cancel Order'}
        </button>
      )}
    </div>
  );
}
