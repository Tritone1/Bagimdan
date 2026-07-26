'use client';
import { useSearchParams } from 'next/navigation';
import { useLocale } from 'next-intl';
import Link from 'next/link';
import { CheckCircle2, Package, ArrowRight } from 'lucide-react';

export default function OrderConfirmationPage() {
  const locale = useLocale();
  const searchParams = useSearchParams();
  const orderId = searchParams.get('order');

  return (
    <div className="max-w-lg mx-auto px-4 py-16 text-center">
      <div className="w-20 h-20 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-6">
        <CheckCircle2 className="w-10 h-10 text-primary-600" />
      </div>
      <h1 className="text-2xl font-bold mb-2">Order Confirmed! 🎉</h1>
      <p className="text-gray-600 mb-6">Thank you for your order. You will receive an email confirmation shortly.</p>

      <div className="card p-4 mb-6 text-left space-y-2 text-sm">
        <div className="flex items-center gap-2 text-gray-600">
          <Package className="w-4 h-4" />
          Your order is being prepared by the farmer.
        </div>
        <p className="text-gray-500 pl-6">You&apos;ll be notified when it&apos;s on the way.</p>
      </div>

      <div className="flex flex-col gap-3">
        {orderId && (
          <Link href={`/${locale}/orders/${orderId}`} className="btn-primary justify-center">
            Track Your Order <ArrowRight className="w-4 h-4" />
          </Link>
        )}
        <Link href={`/${locale}/products`} className="btn-ghost justify-center">
          Continue Shopping
        </Link>
      </div>
    </div>
  );
}
