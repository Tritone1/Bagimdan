import { NextIntlClientProvider } from 'next-intl';
import { getMessages, setRequestLocale } from 'next-intl/server';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from '../../context/AuthContext';
import { CartProvider } from '../../context/CartContext';
import { ComparisonProvider } from '../../context/ComparisonContext';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';

export const dynamic = 'force-dynamic';

export function generateStaticParams() {
  return [{ locale: 'en' }, { locale: 'az' }];
}

export default async function LocaleLayout({ children, params: { locale } }) {
  setRequestLocale(locale);
  const messages = await getMessages();
  return (
    <NextIntlClientProvider locale={locale} messages={messages}>
      <AuthProvider>
        <ComparisonProvider>
          <CartProvider>
            <div lang={locale} className="min-h-screen flex flex-col" style={{ backgroundColor: '#162b19', minHeight: '100vh' }}>
              <Navbar />
              <main className="flex-1 bg-[#f7f4ea] text-gray-900">{children}</main>
              <Footer />
            </div>
            <Toaster position="top-right" toastOptions={{ duration: 3000 }} />
          </CartProvider>
        </ComparisonProvider>
      </AuthProvider>
    </NextIntlClientProvider>
  );
}
