'use client';

import { useEffect, useRef, useState } from 'react';
import { useLocale } from 'next-intl';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { CheckCircle2, Leaf, Loader, Mail, RefreshCw, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { auth as authApi } from '../../../lib/api';
import { useAuth } from '../../../context/AuthContext';

const copy = {
  en: {
    title: 'Verify your seller email',
    waiting: 'Open the verification link sent to your email. Seller sign-in and listing tools stay locked until verification.',
    verifying: 'Verifying your email...',
    success: 'Email verified successfully',
    successMessage: 'Your seller account is ready. You can now create product advertisements.',
    failed: 'Verification failed',
    email: 'Seller email address',
    resend: 'Resend verification email',
    sending: 'Sending...',
    sent: 'A new verification email has been sent.',
    login: 'Back to sign in',
    dashboard: 'Open seller dashboard',
  },
  az: {
    title: 'Satıcı e-poçtunuzu təsdiqləyin',
    waiting: 'E-poçtunuza göndərilən təsdiq keçidini açın. Təsdiqlənənədək satıcı girişi və elan alətləri bağlı qalacaq.',
    verifying: 'E-poçt təsdiqlənir...',
    success: 'E-poçt uğurla təsdiqləndi',
    successMessage: 'Satıcı hesabınız hazırdır. İndi məhsul elanları yarada bilərsiniz.',
    failed: 'Təsdiqləmə alınmadı',
    email: 'Satıcı e-poçt ünvanı',
    resend: 'Təsdiq e-poçtunu yenidən göndər',
    sending: 'Göndərilir...',
    sent: 'Yeni təsdiq e-poçtu göndərildi.',
    login: 'Giriş səhifəsinə qayıt',
    dashboard: 'Satıcı panelini aç',
  },
  ru: {
    title: 'Подтвердите электронную почту продавца',
    waiting: 'Откройте ссылку подтверждения, отправленную на вашу почту. Вход продавца и инструменты объявлений недоступны до подтверждения.',
    verifying: 'Подтверждаем электронную почту...',
    success: 'Электронная почта подтверждена',
    successMessage: 'Аккаунт продавца готов. Теперь вы можете размещать объявления.',
    failed: 'Не удалось подтвердить адрес',
    email: 'Электронная почта продавца',
    resend: 'Отправить письмо повторно',
    sending: 'Отправка...',
    sent: 'Новое письмо с подтверждением отправлено.',
    login: 'Вернуться ко входу',
    dashboard: 'Открыть панель продавца',
  },
};

export default function VerifyEmailPage() {
  const locale = useLocale();
  const text = copy[locale] || copy.en;
  const router = useRouter();
  const searchParams = useSearchParams();
  const { verifyEmail } = useAuth();
  const attempted = useRef(false);
  const token = searchParams.get('token') || '';
  const queryEmail = searchParams.get('email') || '';
  const [email, setEmail] = useState(queryEmail);
  const [state, setState] = useState(token ? 'verifying' : 'waiting');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!token || !queryEmail || attempted.current) return;
    attempted.current = true;
    verifyEmail(queryEmail, token)
      .then(() => setState('success'))
      .catch((requestError) => {
        setError(
          requestError.response?.data?.error ||
          requestError.response?.data?.errors?.[0]?.msg ||
          text.failed
        );
        setState('failed');
      });
  }, [queryEmail, text.failed, token, verifyEmail]);

  const resend = async (event) => {
    event.preventDefault();
    if (!email.trim()) return;
    setSending(true);
    setError('');
    try {
      await authApi.resendVerification(email.trim(), locale);
      toast.success(text.sent);
      setState('waiting');
    } catch (requestError) {
      const message = requestError.response?.data?.error || text.failed;
      setError(message);
      toast.error(message);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4 py-10 bg-gradient-to-br from-[#eef7ec] via-[#f7f4ea] to-white">
      <div className="w-full max-w-lg rounded-2xl border border-green-900/10 bg-white p-7 sm:p-9 shadow-xl shadow-green-950/10">
        <Link href={`/${locale}`} className="inline-flex items-center gap-2 text-[#245c35] font-bold mb-6">
          <Leaf className="w-6 h-6" /> Bağımdan
        </Link>

        <div className="flex items-start gap-4">
          {state === 'verifying' && <Loader className="w-8 h-8 text-[#245c35] animate-spin flex-shrink-0" />}
          {state === 'success' && <CheckCircle2 className="w-8 h-8 text-green-600 flex-shrink-0" />}
          {state === 'failed' && <XCircle className="w-8 h-8 text-red-600 flex-shrink-0" />}
          {state === 'waiting' && <Mail className="w-8 h-8 text-[#245c35] flex-shrink-0" />}
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              {state === 'success' ? text.success : state === 'failed' ? text.failed : text.title}
            </h1>
            <p className="mt-2 text-sm leading-6 text-gray-600">
              {state === 'verifying'
                ? text.verifying
                : state === 'success'
                  ? text.successMessage
                  : error || text.waiting}
            </p>
          </div>
        </div>

        {state === 'success' ? (
          <button
            type="button"
            onClick={() => router.replace(`/${locale}/farmer`)}
            className="btn-primary w-full justify-center mt-7"
          >
            {text.dashboard}
          </button>
        ) : state !== 'verifying' ? (
          <form onSubmit={resend} className="mt-7 space-y-3">
            <label className="block text-sm font-medium text-gray-700">
              {text.email}
              <input
                type="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="input mt-1"
                autoComplete="email"
              />
            </label>
            <button
              type="submit"
              disabled={sending}
              className="btn-primary w-full justify-center gap-2"
            >
              {sending ? (
                <><Loader className="w-4 h-4 animate-spin" /> {text.sending}</>
              ) : (
                <><RefreshCw className="w-4 h-4" /> {text.resend}</>
              )}
            </button>
            <Link
              href={`/${locale}/login`}
              className="btn-outline w-full justify-center"
            >
              {text.login}
            </Link>
          </form>
        ) : null}
      </div>
    </div>
  );
}
