'use client';
import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';
import { useAuth } from '../../../context/AuthContext';
import toast from 'react-hot-toast';
import { Leaf, Loader } from 'lucide-react';

export default function RegisterPage() {
  const locale = useLocale();
  const t = useTranslations('auth');
  const router = useRouter();
  const searchParams = useSearchParams();
  const { register } = useAuth();
  const [form, setForm] = useState({
    email: '', password: '', first_name: '', last_name: '',
    phone: '', role: searchParams.get('role') === 'farmer' ? 'farmer' : 'buyer', farm_name: '', farm_location: '',
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const user = await register(form);
      toast.success(`Welcome to Bagimdan, ${user.first_name}! 🌾`);
      if (user.role === 'farmer') router.push(`/${locale}/farmer`);
      else router.push(`/${locale}`);
    } catch (err) {
      toast.error(err.response?.data?.errors?.[0]?.msg || err.response?.data?.error || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-8 bg-gradient-to-br from-primary-50 to-white">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link href={`/${locale}`} className="inline-flex items-center gap-2 mb-4">
            <Leaf className="w-8 h-8 text-primary-600" />
            <span className="text-2xl font-bold text-primary-700">Bagimdan</span>
          </Link>
          <h1 className="text-2xl font-bold text-gray-900">{t('registerTitle')}</h1>
          <p className="text-gray-500 mt-1">Join your local farmers market</p>
        </div>

        <div className="card p-8">
          {/* Role selection */}
          <div className="grid grid-cols-2 gap-3 mb-5">
            {[{ val: 'buyer', label: t('buyer'), emoji: '🛒' }, { val: 'farmer', label: t('farmer'), emoji: '🌾' }].map(({ val, label, emoji }) => (
              <label key={val} className={`flex items-center gap-2 p-3 rounded-xl border-2 cursor-pointer transition-colors ${form.role === val ? 'border-primary-500 bg-primary-50' : 'border-gray-200'}`}>
                <input type="radio" name="role" value={val} checked={form.role === val} onChange={e => setForm(f => ({ ...f, role: e.target.value }))} className="hidden" />
                <span>{emoji}</span>
                <span className="font-medium text-sm">{label}</span>
              </label>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">{t('firstName')}</label>
                <input required value={form.first_name} onChange={e => setForm(f => ({ ...f, first_name: e.target.value }))} className="input text-sm" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">{t('lastName')}</label>
                <input required value={form.last_name} onChange={e => setForm(f => ({ ...f, last_name: e.target.value }))} className="input text-sm" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">{t('email')}</label>
              <input type="email" required value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} className="input text-sm" />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">{t('phone')}</label>
              <input value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} className="input text-sm" placeholder="+994 50 123 4567" />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">{t('password')}</label>
              <input type="password" required minLength={8} value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} className="input text-sm" />
              <p className="text-xs text-gray-400 mt-1">Minimum 8 characters</p>
            </div>

            {form.role === 'farmer' && (
              <>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">{t('farmName')} *</label>
                  <input required value={form.farm_name} onChange={e => setForm(f => ({ ...f, farm_name: e.target.value }))} className="input text-sm" placeholder="e.g. Məmmədov Family Farm" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">{t('farmLocation')}</label>
                  <input value={form.farm_location} onChange={e => setForm(f => ({ ...f, farm_location: e.target.value }))} className="input text-sm" placeholder="e.g. Şamaxı, Azerbaijan" />
                </div>
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-800">
                  Your farm account will be reviewed and verified by our team before you can start selling.
                </div>
              </>
            )}

            <button type="submit" disabled={loading} className="btn-primary w-full justify-center gap-2">
              {loading ? <><Loader className="w-4 h-4 animate-spin" /> Creating account...</> : t('registerBtn')}
            </button>
          </form>

          <p className="text-center text-sm text-gray-600 mt-6">
            {t('haveAccount')}{' '}
            <Link href={`/${locale}/login`} className="text-primary-600 font-medium hover:underline">{t('loginBtn')}</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
