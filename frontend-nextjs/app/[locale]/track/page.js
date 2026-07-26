'use client';
import { useState } from 'react';
import { useLocale } from 'next-intl';
import { tracking as trackingApi } from '../../../lib/api';
import { Package, CheckCircle2, Truck, Home, Clock } from 'lucide-react';
import toast from 'react-hot-toast';

const STEPS = [
  { key: 'pending', label: 'Order Placed', icon: Clock },
  { key: 'processing', label: 'Processing', icon: Package },
  { key: 'shipped', label: 'Shipped', icon: Truck },
  { key: 'delivered', label: 'Delivered', icon: Home },
];

const statusIndex = (status) => STEPS.findIndex(s => s.key === status);

export default function TrackPage() {
  const locale = useLocale();
  const [orderNumber, setOrderNumber] = useState('');
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleTrack = async (e) => {
    e.preventDefault();
    if (!orderNumber.trim()) return;
    setLoading(true);
    try {
      const { data } = await trackingApi.track(orderNumber.trim());
      setOrder(data);
    } catch {
      toast.error('Order not found. Check your order number and try again.');
      setOrder(null);
    } finally {
      setLoading(false);
    }
  };

  const currentStep = order ? statusIndex(order.status) : -1;

  return (
    <div className="max-w-2xl mx-auto px-4 py-12">
      <div className="text-center mb-10">
        <Package className="w-12 h-12 text-primary-600 mx-auto mb-3" />
        <h1 className="text-3xl font-bold">Track Your Order</h1>
        <p className="text-gray-500 mt-2">Enter your order number to see the latest status</p>
      </div>

      <form onSubmit={handleTrack} className="flex gap-2 mb-10">
        <input
          value={orderNumber} onChange={e => setOrderNumber(e.target.value)}
          className="input flex-1 font-mono" placeholder="BG-XXXXXX"
        />
        <button type="submit" disabled={loading} className="btn-primary">
          {loading ? 'Searching...' : 'Track'}
        </button>
      </form>

      {order && (
        <div className="card p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <p className="font-mono text-sm text-gray-500">{order.order_number}</p>
              <p className="font-semibold text-lg capitalize">{order.status}</p>
            </div>
            <p className="text-xl font-bold text-primary-700">₼{parseFloat(order.total_amount).toFixed(2)}</p>
          </div>

          {/* Timeline */}
          <div className="relative">
            {/* Progress bar */}
            <div className="absolute top-5 left-5 right-5 h-0.5 bg-gray-100">
              <div className="h-full bg-primary-500 transition-all duration-500" style={{ width: currentStep >= 0 ? `${(currentStep / (STEPS.length - 1)) * 100}%` : '0%' }} />
            </div>

            <div className="flex justify-between relative">
              {STEPS.map(({ key, label, icon: Icon }, i) => {
                const done = i <= currentStep;
                return (
                  <div key={key} className="flex flex-col items-center gap-2 flex-1">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center z-10 ${done ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-400'}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className={`text-xs text-center ${done ? 'text-primary-700 font-medium' : 'text-gray-400'}`}>{label}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Pickup info */}
          {order.pickup && (
            <div className="mt-6 bg-amber-50 rounded-xl p-4 text-sm">
              <p className="font-medium text-amber-800 mb-1">Local Pickup</p>
              <p className="text-amber-700">{order.pickup.location_name} — {order.pickup.address}</p>
              {order.pickup.scheduled_time && <p className="text-amber-600 mt-1">Scheduled: {new Date(order.pickup.scheduled_time).toLocaleString()}</p>}
            </div>
          )}

          {/* Items */}
          <div className="mt-6 border-t border-gray-100 pt-4">
            <p className="text-sm font-medium text-gray-600 mb-3">Order Items</p>
            <div className="space-y-2">
              {order.items?.map(item => (
                <div key={item.id} className="flex justify-between text-sm">
                  <span>{item.product_name} × {item.quantity} {item.unit}</span>
                  <span className="font-medium">₼{parseFloat(item.total_price).toFixed(2)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
