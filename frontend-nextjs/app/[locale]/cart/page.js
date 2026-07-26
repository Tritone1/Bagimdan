'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import Image from 'next/image';
import { useCart } from '../../../context/CartContext';
import { coupons as couponsApi, mediaUrl } from '../../../lib/api';
import { Trash2, Plus, Minus, ShoppingBag, Tag } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';

export default function CartPage() {
  const locale = useLocale();
  const t = useTranslations('cart');
  const { items, subtotal, updateItem, removeItem, clearCart } = useCart();
  const { user } = useAuth();
  const [couponCode, setCouponCode] = useState('');
  const [coupon, setCoupon] = useState(null);
  const [couponError, setCouponError] = useState('');
  const [applyingCoupon, setApplyingCoupon] = useState(false);

  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) return;
    setApplyingCoupon(true);
    setCouponError('');
    try {
      const { data } = await couponsApi.validate(couponCode, subtotal.toFixed(2));
      if (data.valid) {
        setCoupon(data.coupon);
      } else {
        setCouponError(data.message || 'Invalid coupon');
        setCoupon(null);
      }
    } catch {
      setCouponError('Invalid or expired coupon');
      setCoupon(null);
    } finally {
      setApplyingCoupon(false);
    }
  };

  const shipping = subtotal >= 20 ? 0 : 3.99;
  const discount = coupon ? parseFloat(coupon.discount) : 0;
  const total = Math.max(0, subtotal - discount + shipping);

  if (!user) return (
    <div className="max-w-2xl mx-auto px-4 py-16 text-center">
      <ShoppingBag className="w-16 h-16 text-gray-200 mx-auto mb-4" />
      <h2 className="text-xl font-semibold mb-2">Please login to view your cart</h2>
      <Link href={`/${locale}/login`} className="btn-primary">Login</Link>
    </div>
  );

  if (items.length === 0) return (
    <div className="max-w-2xl mx-auto px-4 py-16 text-center">
      <ShoppingBag className="w-16 h-16 text-gray-200 mx-auto mb-4" />
      <h2 className="text-xl font-semibold mb-2">{t('empty')}</h2>
      <Link href={`/${locale}/products`} className="btn-primary">{t('shopNow')}</Link>
    </div>
  );

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-2xl font-bold mb-6">{t('title')}</h1>

      <div className="grid lg:grid-cols-3 gap-8">
        {/* Cart items */}
        <div className="lg:col-span-2 space-y-3">
          {items.map(item => (
            <div key={item.id} className="card p-4 flex items-center gap-4">
              <Link href={`/${locale}/products/${item.product_id}`} className="w-16 h-16 rounded-xl bg-gray-100 flex-shrink-0 overflow-hidden relative">
                {item.image_url ? (
                  <Image src={mediaUrl(item.image_url)} alt={item.name} fill className="object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-2xl">🌾</div>
                )}
              </Link>

              <div className="flex-1 min-w-0">
                <Link href={`/${locale}/products/${item.product_id}`} className="font-medium text-gray-900 hover:text-primary-600 transition-colors line-clamp-1">{item.name}</Link>
                <p className="text-xs text-gray-500">{item.farm_name}</p>
                <p className="text-sm text-gray-500">₼{parseFloat(item.sale_price || item.price).toFixed(2)} / {item.unit}</p>
              </div>

              <div className="flex items-center gap-2">
                <button onClick={() => updateItem(item.id, item.quantity - 1)} disabled={item.quantity <= 1} className="w-7 h-7 rounded-lg border border-gray-200 flex items-center justify-center hover:bg-gray-50 disabled:opacity-40">
                  <Minus className="w-3 h-3" />
                </button>
                <span className="w-6 text-center text-sm font-medium">{item.quantity}</span>
                <button onClick={() => updateItem(item.id, item.quantity + 1)} disabled={item.quantity >= item.stock_quantity} className="w-7 h-7 rounded-lg border border-gray-200 flex items-center justify-center hover:bg-gray-50 disabled:opacity-40">
                  <Plus className="w-3 h-3" />
                </button>
              </div>

              <div className="text-right">
                <p className="font-semibold">₼{(parseFloat(item.sale_price || item.price) * item.quantity).toFixed(2)}</p>
                <button onClick={() => removeItem(item.id)} className="text-xs text-gray-400 hover:text-red-500 transition-colors flex items-center gap-0.5 mt-0.5">
                  <Trash2 className="w-3 h-3" /> {t('remove')}
                </button>
              </div>
            </div>
          ))}

          <div className="flex justify-end">
            <button onClick={clearCart} className="text-sm text-gray-400 hover:text-red-500 transition-colors">
              Clear cart
            </button>
          </div>
        </div>

        {/* Summary */}
        <div className="card p-5 h-fit space-y-4">
          <h2 className="font-semibold text-lg">Order Summary</h2>

          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-600">{t('subtotal')}</span>
              <span>₼{subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">{t('shipping')}</span>
              <span className={shipping === 0 ? 'text-primary-600' : ''}>{shipping === 0 ? t('freeShipping') : `₼${shipping.toFixed(2)}`}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-primary-600">
                <span>{t('discount')}</span>
                <span>-₼{discount.toFixed(2)}</span>
              </div>
            )}
            <div className="border-t border-gray-100 pt-2 flex justify-between font-bold text-base">
              <span>{t('total')}</span>
              <span>₼{total.toFixed(2)}</span>
            </div>
          </div>

          {/* Coupon */}
          <div>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Tag className="absolute left-2.5 top-2.5 w-4 h-4 text-gray-400" />
                <input
                  value={couponCode}
                  onChange={e => { setCouponCode(e.target.value.toUpperCase()); setCouponError(''); }}
                  placeholder={t('couponPlaceholder')}
                  className="input pl-8 text-sm py-2"
                />
              </div>
              <button onClick={handleApplyCoupon} disabled={applyingCoupon} className="btn-outline text-sm py-2 px-3">
                {t('applyCoupon')}
              </button>
            </div>
            {couponError && <p className="text-xs text-red-500 mt-1">{couponError}</p>}
            {coupon && <p className="text-xs text-primary-600 mt-1">✓ {t('couponApplied')}</p>}
          </div>

          {shipping > 0 && (
            <p className="text-xs text-gray-500">Add ₼{(20 - subtotal).toFixed(2)} more for free shipping!</p>
          )}

          <Link
            href={`/${locale}/checkout${coupon ? `?coupon=${couponCode}` : ''}`}
            className="btn-primary w-full justify-center"
          >
            {t('checkout')}
          </Link>
          <Link href={`/${locale}/products`} className="btn-ghost w-full justify-center text-sm">
            {t('continueShopping')}
          </Link>
        </div>
      </div>
    </div>
  );
}
