'use client';
import { useState } from 'react';
import { useLocale } from 'next-intl';
import Link from 'next/link';
import { auth as authApi } from '../../../lib/api';
import { Mail, Loader, CheckCircle } from 'lucide-react';
import toast from 'react-hot-toast';

const copy = {
  en: { error: 'Something went wrong', check: 'Check your email', sent: 'We sent a password reset link to', back: 'Back to sign in', title: 'Forgot password', subtitle: 'Enter your email to receive a reset link', email: 'Email address', sending: 'Sending...', submit: 'Send reset link', remember: 'Remember it?', signIn: 'Sign in' },
  az: { error: 'Xəta baş verdi', check: 'E-poçtunuzu yoxlayın', sent: 'Şifrəni yeniləmə keçidini bu ünvana göndərdik:', back: 'Girişə qayıt', title: 'Şifrəni unutmusunuz?', subtitle: 'Yeniləmə keçidi almaq üçün e-poçtunuzu daxil edin', email: 'E-poçt ünvanı', sending: 'Göndərilir...', submit: 'Yeniləmə keçidini göndər', remember: 'Şifrəni xatırladınız?', signIn: 'Daxil olun' },
  ru: { error: 'Произошла ошибка', check: 'Проверьте почту', sent: 'Мы отправили ссылку для сброса пароля на', back: 'Вернуться ко входу', title: 'Забыли пароль?', subtitle: 'Введите электронную почту, чтобы получить ссылку для сброса', email: 'Электронная почта', sending: 'Отправка...', submit: 'Отправить ссылку', remember: 'Вспомнили пароль?', signIn: 'Войти' },
};

export default function ForgotPasswordPage() {
  const locale = useLocale();
  const text = copy[locale] || copy.en;
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await authApi.forgotPassword(email, locale);
      setSent(true);
    } catch (err) {
      toast.error(err.response?.data?.error || text.error);
    } finally {
      setLoading(false);
    }
  };

  if (sent) return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="text-center max-w-sm">
        <CheckCircle className="w-16 h-16 text-primary-600 mx-auto mb-4" />
        <h1 className="text-2xl font-bold mb-2">{text.check}</h1>
        <p className="text-gray-500 mb-6">{text.sent} <strong>{email}</strong></p>
        <Link href={`/${locale}/login`} className="btn-primary">{text.back}</Link>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="text-4xl mb-3">🌾</div>
          <h1 className="text-2xl font-bold">{text.title}</h1>
          <p className="text-gray-500 mt-1">{text.subtitle}</p>
        </div>

        <form onSubmit={handleSubmit} className="card p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1.5">{text.email}</label>
            <div className="relative">
              <Mail className="absolute left-3 top-2.5 w-5 h-5 text-gray-400" />
              <input
                type="email" required value={email}
                onChange={e => setEmail(e.target.value)}
                className="input pl-10" placeholder="you@example.com"
              />
            </div>
          </div>
          <button type="submit" disabled={loading} className="btn-primary w-full flex items-center justify-center gap-2">
            {loading ? <><Loader className="w-4 h-4 animate-spin" /> {text.sending}</> : text.submit}
          </button>
        </form>

        <p className="text-center text-sm text-gray-500 mt-4">
          {text.remember} <Link href={`/${locale}/login`} className="text-primary-600 hover:underline">{text.signIn}</Link>
        </p>
      </div>
    </div>
  );
}
