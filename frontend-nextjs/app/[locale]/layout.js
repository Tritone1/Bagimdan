import { NextIntlClientProvider } from 'next-intl';
import { getMessages, setRequestLocale } from 'next-intl/server';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from '../../context/AuthContext';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';

export const dynamic = 'force-dynamic';

export function generateStaticParams() {
  return [{ locale: 'az' }, { locale: 'en' }, { locale: 'ru' }];
}

export default async function LocaleLayout({ children, params }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const messages = await getMessages();
  return (
    <NextIntlClientProvider locale={locale} messages={messages}>
      <AuthProvider>
        <div lang={locale} className="min-h-screen flex flex-col" style={{ backgroundColor: '#f4f0e6', minHeight: '100vh' }}>
          <Navbar />
          <main className="flex-1 bg-[#f4f0e6] text-[#25342f]">{children}</main>
          <Footer />
        </div>
        <Toaster position="top-right" toastOptions={{ duration: 3000 }} />
      </AuthProvider>
    </NextIntlClientProvider>
  );
}
