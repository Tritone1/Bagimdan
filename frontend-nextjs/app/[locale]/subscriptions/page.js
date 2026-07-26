'use client';
import { useState, useEffect } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { subscriptions as subsApi } from '../../../lib/api';
import { useAuth } from '../../../context/AuthContext';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { Check, Loader } from 'lucide-react';

function parseFeatures(value) {
  if (Array.isArray(value)) {
    return value;
  }

  if (typeof value !== 'string' || !value.trim()) {
    return [];
  }

  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function SubscriptionsPage() {
  const locale = useLocale();
  const t = useTranslations('subscriptions');
  const { user } = useAuth();
  const router = useRouter();
  const [plans, setPlans] = useState([]);
  const [mySubs, setMySubs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [subscribing, setSubscribing] = useState(null);

  useEffect(() => {
    subsApi.plans().then(r => setPlans(r.data)).catch(() => {}).finally(() => setLoading(false));
    if (user) subsApi.my().then(r => setMySubs(r.data)).catch(() => {});
  }, [user]);

  const handleSubscribe = async (planId) => {
    if (!user) { router.push(`/${locale}/login`); return; }
    setSubscribing(planId);
    try {
      await subsApi.create({ plan_id: planId });
      toast.success('Subscribed successfully!');
      const r = await subsApi.my();
      setMySubs(r.data);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to subscribe');
    } finally {
      setSubscribing(null);
    }
  };

  const handleCancel = async (id) => {
    if (!confirm('Cancel this subscription?')) return;
    try {
      await subsApi.cancel(id);
      toast.success('Subscription cancelled');
      const r = await subsApi.my();
      setMySubs(r.data);
    } catch {
      toast.error('Failed to cancel');
    }
  };

  const cycleLabel = (cycle) => ({ weekly: t('perWeek'), monthly: t('perMonth'), biweekly: t('biweekly') }[cycle] || cycle);

  return (
    <div className="max-w-5xl mx-auto px-4 py-12">
      <div className="text-center mb-12">
        <h1 className="text-3xl font-bold text-gray-900 mb-3">{t('title')}</h1>
        <p className="text-gray-500 max-w-lg mx-auto">{t('subtitle')}</p>
      </div>

      {/* Plans */}
      {loading ? (
        <div className="grid md:grid-cols-3 gap-6">
          {[1,2,3].map(i => <div key={i} className="card p-6 h-60 animate-pulse bg-gray-100" />)}
        </div>
      ) : (
        <div className="grid md:grid-cols-3 gap-6 mb-12">
          {plans.map(plan => {
            const features = parseFeatures(plan.features);
            const alreadySubscribed = mySubs.some(s => s.plan_id === plan.id && s.status === 'active');

            return (
              <div key={plan.id} className="card p-6 flex flex-col hover:shadow-md transition-shadow relative">
                <div className="text-4xl mb-3">
                  {plan.billing_cycle === 'weekly' ? '🥗' : plan.billing_cycle === 'monthly' ? '🍯' : '📦'}
                </div>
                <h3 className="text-lg font-bold mb-1">{plan.name}</h3>
                <p className="text-sm text-gray-500 mb-3">{plan.description}</p>
                <div className="text-2xl font-bold text-primary-700 mb-1">
                  ₼{parseFloat(plan.price).toFixed(2)}
                  <span className="text-sm font-normal text-gray-500 ml-1">{cycleLabel(plan.billing_cycle)}</span>
                </div>
                <ul className="space-y-1.5 my-4 flex-1">
                  {features.map((f, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-gray-600">
                      <Check className="w-4 h-4 text-primary-600 flex-shrink-0 mt-0.5" />
                      {f}
                    </li>
                  ))}
                </ul>
                <button
                  onClick={() => !alreadySubscribed && handleSubscribe(plan.id)}
                  disabled={subscribing === plan.id || alreadySubscribed}
                  className={`w-full py-2.5 rounded-xl font-medium transition-colors ${alreadySubscribed ? 'bg-gray-100 text-gray-400 cursor-default' : 'btn-primary justify-center'}`}
                >
                  {subscribing === plan.id ? (
                    <span className="flex items-center justify-center gap-1"><Loader className="w-4 h-4 animate-spin" /> Subscribing...</span>
                  ) : alreadySubscribed ? 'Active' : t('subscribe')}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* My subscriptions */}
      {user && mySubs.length > 0 && (
        <div>
          <h2 className="text-xl font-bold mb-4">{t('mySubscriptions')}</h2>
          <div className="space-y-3">
            {mySubs.map(sub => (
              <div key={sub.id} className="card p-4 flex items-center justify-between">
                <div>
                  <p className="font-medium">{sub.plan_name}</p>
                  <p className="text-sm text-gray-500">₼{parseFloat(sub.price).toFixed(2)} {cycleLabel(sub.billing_cycle)}</p>
                  {sub.next_billing_date && (
                    <p className="text-xs text-gray-400 mt-0.5">{t('nextDelivery')}: {new Date(sub.next_billing_date).toLocaleDateString()}</p>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  <span className={`text-xs px-2 py-1 rounded-full font-medium ${sub.status === 'active' ? 'bg-green-100 text-green-700' : sub.status === 'paused' ? 'bg-yellow-100 text-yellow-700' : 'bg-gray-100 text-gray-500'}`}>
                    {sub.status}
                  </span>
                  {sub.status === 'active' && (
                    <button onClick={() => handleCancel(sub.id)} className="text-xs text-gray-400 hover:text-red-500 transition-colors">Cancel</button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
