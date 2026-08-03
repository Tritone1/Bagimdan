'use client';

import {
  ChevronDown,
  Heart,
  Leaf,
  LogOut,
  Menu,
  Plus,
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

const navLinkClass = 'text-sm font-medium text-[#f5ede0] hover:text-[#e8a020] transition-colors';

export default function Navbar() {
  const locale = useLocale();
  const translations = {
    az: {
    listings: 'Elanlar',
    sellers: 'Satıcılar',
    how: 'Necə işləyir',
    saved: 'Saxlanılan elanlar',
    newListing: 'Yeni elan',
    buyRequest: 'Alış sorğusu',
    account: 'Hesab menyusu',
    profile: 'Profilim',
    admin: 'Admin paneli',
    dashboard: 'Satıcı paneli',
    myListings: 'Elanlarım',
    publicProfile: 'İctimai əlaqə profili',
    logout: 'Çıxış',
    sellerLogin: 'Satıcı girişi',
    becomeSeller: 'Satıcı ol',
    createSeller: 'Satıcı hesabı yarat',
      navigation: 'Naviqasiyanı aç və ya bağla',
    },
    ru: {
      listings: 'Объявления',
      sellers: 'Продавцы',
      how: 'Как это работает',
      saved: 'Сохранённые объявления',
      newListing: 'Новое объявление',
      buyRequest: 'Запрос на покупку',
      account: 'Меню аккаунта',
      profile: 'Мой профиль',
      admin: 'Панель администратора',
      dashboard: 'Панель продавца',
      myListings: 'Мои объявления',
      publicProfile: 'Публичный профиль',
      logout: 'Выйти',
      sellerLogin: 'Вход для продавцов',
      becomeSeller: 'Стать продавцом',
      createSeller: 'Создать аккаунт продавца',
      navigation: 'Открыть или закрыть навигацию',
    },
    en: {
    listings: 'Listings',
    sellers: 'Sellers',
    how: 'How it works',
    saved: 'Saved listings',
    newListing: 'New listing',
    buyRequest: 'Buy request',
    account: 'Account menu',
    profile: 'My profile',
    admin: 'Admin dashboard',
    dashboard: 'Seller dashboard',
    myListings: 'My listings',
    publicProfile: 'Public contact profile',
    logout: 'Log out',
    sellerLogin: 'Seller sign in',
    becomeSeller: 'Become a seller',
    createSeller: 'Create seller account',
      navigation: 'Toggle navigation',
    },
  };
  const text = translations[locale] || translations.en;
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  const switchLocale = (nextLocale) => {
    const nextPath = pathname.replace(/^\/(en|az|ru)(?=\/|$)/, `/${nextLocale}`);
    const query = typeof window === 'undefined' ? '' : window.location.search;
    const hash = typeof window === 'undefined' ? '' : window.location.hash;
    router.push(`${nextPath === pathname ? `/${nextLocale}` : nextPath}${query}${hash}`);
  };

  const handleLogout = () => {
    logout();
    setUserMenuOpen(false);
    router.push(`/${locale}`);
  };

  const closeMobileMenu = () => setMenuOpen(false);

  return (
    <header className="sticky top-0 z-50 border-b border-[#e8a020]/20 bg-[#162b19]">
      <nav className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <Link href={`/${locale}`} className="flex items-center gap-2 flex-shrink-0">
          <span className="w-8 h-8 rounded-lg bg-[#e8a020] text-[#162b19] grid place-items-center">
            <Leaf className="w-5 h-5" />
          </span>
          <span className="font-bold text-lg text-[#f5ede0]">Bağımdan</span>
        </Link>

        <div className="hidden md:flex items-center gap-7">
          <Link href={`/${locale}/products`} className={navLinkClass}>{text.listings}</Link>
          <Link href={`/${locale}/farms`} className={navLinkClass}>{text.sellers}</Link>
          <Link href={`/${locale}/#how-it-works`} className={navLinkClass}>{text.how}</Link>
        </div>

        <div className="hidden md:flex items-center gap-3">
          <div className="flex items-center rounded-lg border border-[#e8a020]/30 p-1">
            {SUPPORTED_LOCALES.map(language => (
              <button
                key={language}
                type="button"
                onClick={() => switchLocale(language)}
                className={`px-2.5 py-1 rounded-md text-xs font-bold uppercase ${
                  locale === language ? 'bg-[#e8a020] text-[#162b19]' : 'text-[#d7cbb7]'
                }`}
              >
                {language}
              </button>
            ))}
          </div>

          {user ? (
            <>
              <Link
                href={`/${locale}/wishlist`}
                aria-label={text.saved}
                title={text.saved}
                className="text-[#f5ede0] hover:text-[#e8a020] p-2"
              >
                <Heart className="w-5 h-5" />
              </Link>

              {user.role === 'farmer' && (
                <Link href={`/${locale}/farmer/products/new`} className="inline-flex items-center gap-1.5 rounded-lg bg-[#e8a020] px-3 py-2 text-xs font-bold text-[#162b19]">
                  <Plus className="w-4 h-4" /> {text.newListing}
                </Link>
              )}
              {user.role === 'buyer' && (
                <Link href={`/${locale}/buy-requests/new`} className="inline-flex items-center gap-1.5 rounded-lg bg-[#e8a020] px-3 py-2 text-xs font-bold text-[#162b19]">
                  <ShoppingBasket className="w-4 h-4" /> {text.buyRequest}
                </Link>
              )}

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setUserMenuOpen(open => !open)}
                  aria-label={text.account}
                  className="flex items-center gap-1 text-[#f5ede0] p-2"
                >
                  <User className="w-5 h-5" />
                  <ChevronDown className="w-4 h-4" />
                </button>

                {userMenuOpen && (
                  <div className="absolute right-0 top-11 w-56 rounded-xl bg-white p-2 text-gray-900 shadow-xl border border-gray-100">
                    <p className="px-3 py-2 text-sm font-bold border-b border-gray-100 mb-1 truncate">
                      {user.first_name || user.email}
                    </p>
                    <MenuLink href={`/${locale}/profile`}>{text.profile}</MenuLink>
                    {user.role === 'admin' && <MenuLink href={`/${locale}/admin`}>{text.admin}</MenuLink>}
                    {user.role === 'farmer' && <MenuLink href={`/${locale}/farmer`}>{text.dashboard}</MenuLink>}
                    {user.role === 'farmer' && <MenuLink href={`/${locale}/farmer/products`}>{text.myListings}</MenuLink>}
                    {user.role === 'farmer' && <MenuLink href={`/${locale}/farmer/profile`}>{text.publicProfile}</MenuLink>}
                    <MenuLink href={`/${locale}/wishlist`}>{text.saved}</MenuLink>
                    <button onClick={handleLogout} className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-700 hover:bg-red-50 rounded-lg">
                      <LogOut className="w-4 h-4" /> {text.logout}
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              <Link href={`/${locale}/login`} className={navLinkClass}>
                {text.sellerLogin}
              </Link>
              <Link href={`/${locale}/register`} className="rounded-lg bg-[#e8a020] px-4 py-2 text-sm font-bold text-[#162b19]">
                {text.becomeSeller}
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMenuOpen(open => !open)}
          className="md:hidden text-[#f5ede0] p-2"
          aria-label={text.navigation}
        >
          {menuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </nav>

      {menuOpen && (
        <div className="md:hidden border-t border-[#e8a020]/20 px-4 py-4 space-y-2 bg-[#162b19]">
          <MobileLink href={`/${locale}/products`} onClick={closeMobileMenu}>{text.listings}</MobileLink>
          <MobileLink href={`/${locale}/farms`} onClick={closeMobileMenu}>{text.sellers}</MobileLink>
          <MobileLink href={`/${locale}/#how-it-works`} onClick={closeMobileMenu}>{text.how}</MobileLink>
          {user && <MobileLink href={`/${locale}/wishlist`} onClick={closeMobileMenu}>{text.saved}</MobileLink>}
          {user && <MobileLink href={`/${locale}/profile`} onClick={closeMobileMenu}>{text.profile}</MobileLink>}
          {user?.role === 'farmer' && <MobileLink href={`/${locale}/farmer`} onClick={closeMobileMenu}>{text.dashboard}</MobileLink>}
          {user?.role === 'farmer' && <MobileLink href={`/${locale}/farmer/products/new`} onClick={closeMobileMenu}>{text.newListing}</MobileLink>}
          {user && <MobileLink href={`/${locale}/buy-requests/new`} onClick={closeMobileMenu}>{text.buyRequest}</MobileLink>}
          {!user && <MobileLink href={`/${locale}/login`} onClick={closeMobileMenu}>
            {text.sellerLogin}
          </MobileLink>}
          {!user && <MobileLink href={`/${locale}/register`} onClick={closeMobileMenu}>
            {text.createSeller}
          </MobileLink>}
          <div className="flex gap-2 pt-2">
            {SUPPORTED_LOCALES.map(language => (
              <button
                key={language}
                type="button"
                onClick={() => {
                  switchLocale(language);
                  closeMobileMenu();
                }}
                className={`px-4 py-2 rounded-lg text-xs font-bold uppercase ${
                  locale === language ? 'bg-[#e8a020] text-[#162b19]' : 'border border-[#e8a020]/30 text-[#f5ede0]'
                }`}
              >
                {language}
              </button>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}

function MenuLink({ href, children }) {
  return <Link href={href} className="block px-3 py-2 text-sm hover:bg-gray-50 rounded-lg">{children}</Link>;
}

function MobileLink({ href, onClick, children }) {
  return <Link href={href} onClick={onClick} className="block py-2 text-sm font-medium text-[#f5ede0]">{children}</Link>;
}
