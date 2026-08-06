'use client';

import {
  Bot,
  ChevronDown,
  Heart,
  LayoutGrid,
  Leaf,
  LogOut,
  Menu,
  Plus,
  Search,
  ShoppingBasket,
  User,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useLocale } from 'next-intl';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { SUPPORTED_LOCALES } from '../lib/localization';

const copy = {
  en: {
    catalog: 'Catalog', search: 'Search farm products', sellers: 'Sellers', how: 'How it works', saved: 'Saved listings',
    assistant: 'AI Assistant',
    newListing: 'New listing', buyRequest: 'Buy request', account: 'Account menu', profile: 'My profile', admin: 'Admin dashboard',
    dashboard: 'Seller dashboard', myListings: 'My listings', publicProfile: 'Public profile', logout: 'Log out',
    sellerLogin: 'Sign in', becomeSeller: 'Post a listing', navigation: 'Toggle navigation',
  },
  az: {
    catalog: 'Kataloq', search: 'Kənd təsərrüfatı məhsulu axtarın', sellers: 'Satıcılar', how: 'Necə işləyir', saved: 'Saxlanılan elanlar',
    assistant: 'AI köməkçisi',
    newListing: 'Yeni elan', buyRequest: 'Alış sorğusu', account: 'Hesab menyusu', profile: 'Profilim', admin: 'Admin paneli',
    dashboard: 'Satıcı paneli', myListings: 'Elanlarım', publicProfile: 'İctimai profil', logout: 'Çıxış',
    sellerLogin: 'Daxil ol', becomeSeller: 'Elan yerləşdir', navigation: 'Naviqasiyanı aç və ya bağla',
  },
  ru: {
    catalog: 'Каталог', search: 'Поиск фермерских продуктов', sellers: 'Продавцы', how: 'Как это работает', saved: 'Сохранённые',
    assistant: 'ИИ-помощник',
    newListing: 'Новое объявление', buyRequest: 'Запрос на покупку', account: 'Меню аккаунта', profile: 'Мой профиль', admin: 'Админ-панель',
    dashboard: 'Панель продавца', myListings: 'Мои объявления', publicProfile: 'Публичный профиль', logout: 'Выйти',
    sellerLogin: 'Войти', becomeSeller: 'Подать объявление', navigation: 'Открыть или закрыть навигацию',
  },
};

export default function Navbar() {
  const locale = useLocale();
  const text = copy[locale] || copy.en;
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const switchLocale = nextLocale => {
    const nextPath = pathname.replace(/^\/(en|az|ru)(?=\/|$)/, `/${nextLocale}`);
    const query = typeof window === 'undefined' ? '' : window.location.search;
    const hash = typeof window === 'undefined' ? '' : window.location.hash;
    router.push(`${nextPath === pathname ? `/${nextLocale}` : nextPath}${query}${hash}`);
  };

  const handleSearch = event => {
    event.preventDefault();
    const query = searchQuery.trim();
    router.push(`/${locale}/products${query ? `?search=${encodeURIComponent(query)}` : ''}`);
    setMenuOpen(false);
  };

  const handleLogout = () => {
    logout();
    setUserMenuOpen(false);
    router.push(`/${locale}`);
  };

  return (
    <header className="sticky top-0 z-50 border-b border-[#31594f] bg-[#173f35]/95 text-[#f7f2e8] backdrop-blur">
      <nav className="mx-auto flex h-[72px] max-w-[1280px] items-center gap-3 px-4 sm:px-6">
        <Link href={`/${locale}`} className="flex shrink-0 items-center gap-2" aria-label="Bağımdan">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#e6b857] text-[#173f35] shadow-sm">
            <Leaf className="h-5 w-5" />
          </span>
          <span className="hidden text-xl font-black tracking-[-0.03em] text-[#fffaf0] sm:block">Bağımdan<span className="text-[#e6b857]">.</span></span>
        </Link>

        <Link
          href={`/${locale}/products`}
          className="hidden h-11 shrink-0 items-center gap-2 rounded-xl bg-[#285247] px-4 text-sm font-bold text-white transition hover:bg-[#315f52] md:inline-flex"
        >
          <LayoutGrid className="h-4 w-4" /> {text.catalog}
        </Link>

        <form onSubmit={handleSearch} className="relative hidden min-w-0 flex-1 lg:block">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8d94a3]" />
          <input
            type="search"
            value={searchQuery}
            onChange={event => setSearchQuery(event.target.value)}
            placeholder={text.search}
            className="h-11 w-full rounded-xl border border-[#466b61] bg-[#fffefa] pl-11 pr-4 text-sm text-[#25342f] outline-none transition placeholder:text-[#8b938e] focus:border-[#e6b857] focus:ring-2 focus:ring-[#e6b857]/25"
          />
        </form>

        <div className="ml-auto hidden items-center gap-4 md:flex">
          <Link href={`/${locale}/farms`} className="hidden text-sm font-semibold text-[#dce7e1] hover:text-white xl:block">{text.sellers}</Link>
          <Link href={`/${locale}/#how-it-works`} className="hidden text-sm font-semibold text-[#dce7e1] hover:text-white xl:block">{text.how}</Link>
          <Link href={`/${locale}/ai-chat`} title={text.assistant} className="inline-flex h-10 items-center gap-1.5 rounded-lg px-2 text-sm font-semibold text-[#dce7e1] hover:bg-white/10 hover:text-[#e6b857]">
            <Bot className="h-4 w-4" /><span className="hidden 2xl:inline">{text.assistant}</span>
          </Link>

          <div className="flex items-center rounded-lg border border-[#52756b] p-0.5">
            {SUPPORTED_LOCALES.map(language => (
              <button
                key={language}
                type="button"
                onClick={() => switchLocale(language)}
                className={`rounded-md px-2 py-1.5 text-[10px] font-extrabold uppercase ${locale === language ? 'bg-[#e6b857] text-[#173f35]' : 'text-[#dce7e1] hover:text-white'}`}
              >
                {language}
              </button>
            ))}
          </div>

          {user && (
            <Link href={`/${locale}/wishlist`} aria-label={text.saved} title={text.saved} className="grid h-10 w-10 place-items-center rounded-lg text-[#dce7e1] hover:bg-white/10 hover:text-[#e6b857]">
              <Heart className="h-5 w-5" />
            </Link>
          )}

          {user ? (
            <>
              <Link
                href={user.role === 'buyer' ? `/${locale}/buy-requests/new` : `/${locale}/farmer/products/new`}
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#e6b857] px-4 text-sm font-extrabold text-[#173f35] shadow-sm transition hover:bg-[#d4a849]"
              >
                {user.role === 'buyer' ? <ShoppingBasket className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                {user.role === 'buyer' ? text.buyRequest : text.newListing}
              </Link>

              <div className="relative">
                <button type="button" onClick={() => setUserMenuOpen(open => !open)} aria-label={text.account} className="flex h-10 items-center gap-1 rounded-lg px-2 text-[#dce7e1] hover:bg-white/10">
                  <User className="h-5 w-5" /><ChevronDown className="h-4 w-4" />
                </button>
                {userMenuOpen && (
                  <div className="absolute right-0 top-12 w-56 rounded-xl border border-[#e7e9ee] bg-white p-2 text-[#212c3a] shadow-xl">
                    <p className="mb-1 truncate border-b border-[#eef0f3] px-3 py-2 text-sm font-bold">{user.first_name || user.email}</p>
                    <MenuLink href={`/${locale}/profile`}>{text.profile}</MenuLink>
                    {user.role === 'admin' && <MenuLink href={`/${locale}/admin`}>{text.admin}</MenuLink>}
                    {user.role === 'farmer' && <MenuLink href={`/${locale}/farmer`}>{text.dashboard}</MenuLink>}
                    {user.role === 'farmer' && <MenuLink href={`/${locale}/farmer/products`}>{text.myListings}</MenuLink>}
                    {user.role === 'farmer' && <MenuLink href={`/${locale}/farmer/profile`}>{text.publicProfile}</MenuLink>}
                    <button onClick={handleLogout} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-red-700 hover:bg-red-50"><LogOut className="h-4 w-4" /> {text.logout}</button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              <Link href={`/${locale}/login`} className="text-sm font-bold text-[#dce7e1] hover:text-white">{text.sellerLogin}</Link>
              <Link href={`/${locale}/register`} className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#e6b857] px-4 text-sm font-extrabold text-[#173f35] shadow-sm hover:bg-[#d4a849]"><Plus className="h-4 w-4" /> {text.becomeSeller}</Link>
            </>
          )}
        </div>

        <button type="button" onClick={() => setMenuOpen(open => !open)} className="ml-auto grid h-10 w-10 place-items-center rounded-lg text-white hover:bg-white/10 md:hidden" aria-label={text.navigation}>
          {menuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </nav>

      {menuOpen && (
        <div className="border-t border-[#31594f] bg-[#173f35] px-4 py-4 md:hidden">
          <form onSubmit={handleSearch} className="relative mb-3">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8d94a3]" />
            <input type="search" value={searchQuery} onChange={event => setSearchQuery(event.target.value)} placeholder={text.search} className="h-11 w-full rounded-xl border border-[#466b61] bg-[#fffefa] pl-10 pr-3 text-sm text-[#25342f]" />
          </form>
          <MobileLink href={`/${locale}/products`} onClick={() => setMenuOpen(false)}>{text.catalog}</MobileLink>
          <MobileLink href={`/${locale}/ai-chat`} onClick={() => setMenuOpen(false)}>{text.assistant}</MobileLink>
          <MobileLink href={`/${locale}/farms`} onClick={() => setMenuOpen(false)}>{text.sellers}</MobileLink>
          <MobileLink href={`/${locale}/#how-it-works`} onClick={() => setMenuOpen(false)}>{text.how}</MobileLink>
          {user && <MobileLink href={`/${locale}/wishlist`} onClick={() => setMenuOpen(false)}>{text.saved}</MobileLink>}
          {user && <MobileLink href={`/${locale}/profile`} onClick={() => setMenuOpen(false)}>{text.profile}</MobileLink>}
          {user?.role === 'farmer' && <MobileLink href={`/${locale}/farmer/products/new`} onClick={() => setMenuOpen(false)}>{text.newListing}</MobileLink>}
          {user?.role === 'buyer' && <MobileLink href={`/${locale}/buy-requests/new`} onClick={() => setMenuOpen(false)}>{text.buyRequest}</MobileLink>}
          {!user && <MobileLink href={`/${locale}/login`} onClick={() => setMenuOpen(false)}>{text.sellerLogin}</MobileLink>}
          {!user && <MobileLink href={`/${locale}/register`} onClick={() => setMenuOpen(false)}>{text.becomeSeller}</MobileLink>}
          <div className="mt-3 flex gap-2 border-t border-[#31594f] pt-3">
            {SUPPORTED_LOCALES.map(language => (
              <button key={language} type="button" onClick={() => { switchLocale(language); setMenuOpen(false); }} className={`rounded-lg px-4 py-2 text-xs font-extrabold uppercase ${locale === language ? 'bg-[#e6b857] text-[#173f35]' : 'bg-[#285247] text-[#dce7e1]'}`}>{language}</button>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}

function MenuLink({ href, children }) {
  return <Link href={href} className="block rounded-lg px-3 py-2 text-sm hover:bg-[#f3f4f7]">{children}</Link>;
}

function MobileLink({ href, onClick, children }) {
  return <Link href={href} onClick={onClick} className="block rounded-lg px-3 py-2.5 text-sm font-semibold text-[#eef5f0] hover:bg-white/10">{children}</Link>;
}
