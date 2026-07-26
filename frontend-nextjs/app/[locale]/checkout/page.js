'use client';
import { useState, useEffect } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { useRouter, useSearchParams } from 'next/navigation';
import { useCart } from '../../../context/CartContext';
import { useAuth } from '../../../context/AuthContext';
import { orders as ordersApi, payments as paymentsApi, pickup as pickupApi } from '../../../lib/api';
import { loadStripe } from '@stripe/stripe-js';
import { Elements, PaymentElement, useStripe, useElements } from '@stripe/react-stripe-js';
import toast from 'react-hot-toast';
import { Banknote, CreditCard, MapPin, Home, Loader } from 'lucide-react';
import Link from 'next/link';

function CheckoutForm({ orderId, total, locale, onSuccess }) {
  const stripe = useStripe();
  const elements = useElements();
  const [processing, setProcessing] = useState(false);
  const t = useTranslations('checkout');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!stripe || !elements) return;
    setProcessing(true);

    try {
      const { error, paymentIntent } = await stripe.confirmPayment({
        elements,
        confirmParams: { return_url: `${window.location.origin}/${locale}/checkout/confirmation?order=${orderId}` },
        redirect: 'if_required',
      });

      if (error) {
        toast.error(error.message);
      } else if (paymentIntent?.status === 'succeeded') {
        await paymentsApi.confirm({ payment_intent_id: paymentIntent.id, order_id: orderId });
        await onSuccess();
      } else if (paymentIntent) {
        toast.error(`Payment is ${paymentIntent.status.replaceAll('_', ' ')}. Please try again.`);
      }
    } catch (error) {
      toast.error(error.response?.data?.error || 'Payment confirmation failed');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <PaymentElement />
      <button type="submit" disabled={!stripe || processing} className="btn-primary w-full justify-center gap-2">
        {processing ? <><Loader className="w-4 h-4 animate-spin" /> Processing...</> : `${t('placeOrder')} — ₼${total}`}
      </button>
    </form>
  );
}

export default function CheckoutPage() {
  const locale = useLocale();
  const t = useTranslations('checkout');
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, loading: authLoading } = useAuth();
  const { items, subtotal, clearCart } = useCart();
  const [pickupLocations, setPickupLocations] = useState([]);
  const [clientSecret, setClientSecret] = useState('');
  const [orderId, setOrderId] = useState('');
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [stripeEnabled, setStripeEnabled] = useState(false);
  const [stripeConfigLoading, setStripeConfigLoading] = useState(true);
  const [stripePromise, setStripePromise] = useState(null);

  const [form, setForm] = useState({
    first_name: user?.first_name || '',
    last_name: user?.last_name || '',
    address: '',
    city: '',
    phone: user?.phone || '',
    notes: '',
    delivery_type: 'delivery',
    pickup_location_id: '',
    payment_method: 'cash_on_delivery',
  });

  useEffect(() => {
    pickupApi.locations().then(r => setPickupLocations(r.data)).catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;

    paymentsApi.config()
      .then(({ data }) => {
        if (!active || !data?.enabled || !data?.publishableKey) return;
        setStripePromise(loadStripe(data.publishableKey));
        setStripeEnabled(true);
      })
      .catch(() => {
        if (active) setStripeEnabled(false);
      })
      .finally(() => {
        if (active) setStripeConfigLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!user) return;
    setForm(current => ({
      ...current,
      first_name: current.first_name || user.first_name || '',
      last_name: current.last_name || user.last_name || '',
      phone: current.phone || user.phone || '',
    }));
  }, [user]);

  if (authLoading) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center">
        <Loader className="w-7 h-7 animate-spin text-primary-700" aria-label="Loading checkout" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="text-center py-16">
        <p className="mb-4 text-gray-700">Please sign in to continue to checkout.</p>
        <Link href={`/${locale}/login?redirect=/${locale}/checkout`} className="btn-primary">
          Sign in
        </Link>
      </div>
    );
  }

  const handleCreateOrder = async (e) => {
    e.preventDefault();
    if (items.length === 0) { toast.error('Your cart is empty'); return; }
    if (form.payment_method === 'stripe' && (!stripeEnabled || !stripePromise)) {
      toast.error('Card payment is not configured. Please select cash on delivery.');
      setForm(current => ({ ...current, payment_method: 'cash_on_delivery' }));
      return;
    }
    if (form.delivery_type === 'pickup' && !form.pickup_location_id) {
      toast.error('Please select a pickup location');
      return;
    }
    setLoading(true);

    try {
      const coupon_code = searchParams.get('coupon') || undefined;
      const shipping_address = form.delivery_type === 'delivery' ? {
        first_name: form.first_name,
        last_name: form.last_name,
        address: form.address,
        city: form.city,
        phone: form.phone,
      } : null;

      const { data: order } = await ordersApi.create({
        shipping_address,
        delivery_type: form.delivery_type,
        pickup_location_id: form.pickup_location_id || null,
        notes: form.notes || null,
        coupon_code,
        payment_method: form.payment_method,
      });

      setOrderId(order.id);

      if (form.payment_method === 'cash_on_delivery') {
        await clearCart();
        router.push(`/${locale}/checkout/confirmation?order=${order.id}`);
      } else {
        const { data: payment } = await paymentsApi.createIntent(order.id);
        if (payment.status === 'succeeded' || payment.status === 'processing') {
          await clearCart();
          router.push(`/${locale}/checkout/confirmation?order=${order.id}`);
          return;
        }
        setClientSecret(payment.clientSecret);
        setStep(2);
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to create order');
    } finally {
      setLoading(false);
    }
  };

  const handleSuccess = () => {
    clearCart();
    router.push(`/${locale}/checkout/confirmation?order=${orderId}`);
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold mb-6">{t('title')}</h1>

      {step === 1 && (
        <form onSubmit={handleCreateOrder} className="space-y-6">
          {/* Delivery type */}
          <div className="card p-5">
            <h2 className="font-semibold mb-4">{t('deliveryMethod')}</h2>
            <div className="grid grid-cols-2 gap-3">
              {[
                { value: 'delivery', label: t('delivery'), icon: Home },
                { value: 'pickup', label: t('pickup'), icon: MapPin },
              ].map(({ value, label, icon: Icon }) => (
                <label key={value} className={`flex items-center gap-3 p-3 rounded-xl border-2 cursor-pointer transition-colors ${form.delivery_type === value ? 'border-primary-500 bg-primary-50' : 'border-gray-200 hover:border-gray-300'}`}>
                  <input type="radio" name="delivery_type" value={value} checked={form.delivery_type === value} onChange={e => setForm(f => ({ ...f, delivery_type: e.target.value }))} className="hidden" />
                  <Icon className="w-5 h-5 text-primary-600" />
                  <span className="font-medium text-sm">{label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Delivery address */}
          {form.delivery_type === 'delivery' ? (
            <div className="card p-5 space-y-4">
              <h2 className="font-semibold">{t('shippingInfo')}</h2>
              <div className="grid grid-cols-2 gap-3">
                <input required value={form.first_name} onChange={e => setForm(f => ({ ...f, first_name: e.target.value }))} placeholder={t('firstName')} className="input" />
                <input required value={form.last_name} onChange={e => setForm(f => ({ ...f, last_name: e.target.value }))} placeholder={t('lastName')} className="input" />
              </div>
              <input required value={form.address} onChange={e => setForm(f => ({ ...f, address: e.target.value }))} placeholder={t('address')} className="input" />
              <div className="grid grid-cols-2 gap-3">
                <input required value={form.city} onChange={e => setForm(f => ({ ...f, city: e.target.value }))} placeholder={t('city')} className="input" />
                <input value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} placeholder={t('phone')} className="input" />
              </div>
              <textarea value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} placeholder={t('notes')} rows={2} className="input resize-none" />
            </div>
          ) : (
            <div className="card p-5">
              <h2 className="font-semibold mb-4">Select Pickup Location</h2>
              {pickupLocations.map(loc => (
                <label key={loc.id} className={`flex items-start gap-3 p-3 rounded-xl border-2 cursor-pointer mb-2 transition-colors ${form.pickup_location_id === loc.id ? 'border-primary-500 bg-primary-50' : 'border-gray-200'}`}>
                  <input type="radio" name="pickup_location" value={loc.id} checked={form.pickup_location_id === loc.id} onChange={e => setForm(f => ({ ...f, pickup_location_id: e.target.value }))} className="mt-1" />
                  <div>
                    <p className="font-medium">{loc.name}</p>
                    <p className="text-sm text-gray-500">{loc.address}</p>
                  </div>
                </label>
              ))}
            </div>
          )}

          {/* Payment method */}
          <div className="card p-5">
            <h2 className="font-semibold mb-4">{t('payment')}</h2>
            <div className="space-y-3">
              <label className={`flex items-center gap-3 p-3 rounded-xl border-2 cursor-pointer transition-colors ${form.payment_method === 'cash_on_delivery' ? 'border-primary-500 bg-primary-50' : 'border-gray-200'}`}>
                <input
                  type="radio"
                  name="payment_method"
                  value="cash_on_delivery"
                  checked={form.payment_method === 'cash_on_delivery'}
                  onChange={e => setForm(current => ({ ...current, payment_method: e.target.value }))}
                />
                <Banknote className="w-5 h-5 text-primary-700" />
                <div>
                  <p className="font-medium text-gray-900">Cash on delivery or pickup</p>
                  <p className="text-xs text-gray-600">Pay when you receive or collect the order.</p>
                </div>
              </label>

              <label className={`flex items-center gap-3 p-3 rounded-xl border-2 transition-colors ${stripeEnabled ? 'cursor-pointer' : 'cursor-not-allowed opacity-60'} ${form.payment_method === 'stripe' ? 'border-primary-500 bg-primary-50' : 'border-gray-200'}`}>
                <input
                  type="radio"
                  name="payment_method"
                  value="stripe"
                  disabled={!stripeEnabled}
                  checked={form.payment_method === 'stripe'}
                  onChange={e => setForm(current => ({ ...current, payment_method: e.target.value }))}
                />
                <CreditCard className="w-5 h-5 text-primary-700" />
                <div>
                  <p className="font-medium text-gray-900">Card payment</p>
                  <p className="text-xs text-gray-600">
                    {stripeConfigLoading
                      ? 'Checking card payment availability...'
                      : stripeEnabled
                        ? 'Secure payment powered by Stripe.'
                        : 'Card payment is unavailable until Stripe test keys are configured.'}
                  </p>
                </div>
              </label>
            </div>
          </div>

          {/* Order summary */}
          <div className="card p-4 text-sm space-y-2">
            <div className="flex justify-between"><span className="text-gray-600">Subtotal</span><span>₼{subtotal.toFixed(2)}</span></div>
            <div className="flex justify-between"><span className="text-gray-600">Shipping</span><span>{form.delivery_type === 'pickup' ? 'Free' : subtotal >= 20 ? 'Free' : '₼3.99'}</span></div>
            <div className="flex justify-between font-bold pt-2 border-t border-gray-100">
              <span>Total</span>
              <span>₼{(subtotal + (form.delivery_type === 'pickup' || subtotal >= 20 ? 0 : 3.99)).toFixed(2)}</span>
            </div>
          </div>

          <button type="submit" disabled={loading} className="btn-primary w-full justify-center gap-2">
            {loading
              ? <><Loader className="w-4 h-4 animate-spin" /> Creating order...</>
              : form.payment_method === 'stripe' ? 'Continue to Payment' : 'Place Order'}
          </button>
        </form>
      )}

      {step === 2 && clientSecret && stripePromise && (
        <div className="card p-5">
          <h2 className="font-semibold mb-4">{t('payment')}</h2>
          <Elements stripe={stripePromise} options={{ clientSecret }}>
            <CheckoutForm
              orderId={orderId}
              total={(subtotal + (form.delivery_type === 'pickup' || subtotal >= 20 ? 0 : 3.99)).toFixed(2)}
              locale={locale}
              onSuccess={handleSuccess}
            />
          </Elements>
        </div>
      )}
    </div>
  );
}
