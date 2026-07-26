'use client';

import { useState } from 'react';
import { useLocale } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { CheckCircle, Eye, EyeOff, Loader, LockKeyhole } from 'lucide-react';
import { auth as authApi } from '../../../lib/api';

export default function ResetPasswordPage() {
  const locale = useLocale();
  const searchParams = useSearchParams();
  const token = searchParams.get('token');
  const [form, setForm] = useState({ password: '', confirmPassword: '' });
  const [loading, setLoading] = useState(false);
  const [complete, setComplete] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!token) {
      toast.error('This password reset link is invalid');
      return;
    }
    if (form.password.length < 8) {
      toast.error('Password must contain at least 8 characters');
      return;
    }
    if (form.password !== form.confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }

    setLoading(true);
    try {
      await authApi.resetPassword({ token, password: form.password });
      setComplete(true);
    } catch (error) {
      toast.error(error.response?.data?.error || 'The reset link is invalid or has expired');
    } finally {
      setLoading(false);
    }
  };

  if (complete) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4 bg-[#f7f4ea]">
        <div className="card p-8 text-center max-w-md w-full shadow-lg">
          <CheckCircle className="w-14 h-14 text-primary-600 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-gray-900">Password updated</h1>
          <p className="text-gray-600 mt-2 mb-6">You can now sign in with your email and new password.</p>
          <Link href={`/${locale}/login`} className="btn-primary w-full">Continue to sign in</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-10 bg-gradient-to-br from-[#eef7ec] via-[#f7f4ea] to-white">
      <div className="card p-8 max-w-md w-full shadow-lg shadow-green-950/10">
        <div className="text-center mb-6">
          <LockKeyhole className="w-12 h-12 text-primary-700 mx-auto mb-3" />
          <h1 className="text-2xl font-bold text-gray-900">Create a new password</h1>
          <p className="text-gray-600 mt-1">Use at least 8 characters.</p>
        </div>

        {!token ? (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            This password reset link is missing its security token. Request a new link from the forgot-password page.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">New password</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={form.password}
                  onChange={event => setForm(current => ({ ...current, password: event.target.value }))}
                  className="input pr-11"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(value => !value)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-800"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Confirm password</label>
              <input
                type={showPassword ? 'text' : 'password'}
                required
                minLength={8}
                autoComplete="new-password"
                value={form.confirmPassword}
                onChange={event => setForm(current => ({ ...current, confirmPassword: event.target.value }))}
                className="input"
              />
            </div>

            <button type="submit" disabled={loading} className="btn-primary w-full gap-2">
              {loading ? <><Loader className="w-4 h-4 animate-spin" /> Updating...</> : 'Update password'}
            </button>
          </form>
        )}

        <p className="text-center text-sm text-gray-600 mt-6">
          <Link href={`/${locale}/login`} className="text-primary-700 font-medium hover:underline">Back to sign in</Link>
        </p>
      </div>
    </div>
  );
}
