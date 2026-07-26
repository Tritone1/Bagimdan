'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useTranslations, useLocale } from 'next-intl';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import {
  ShoppingCart, Heart, User, Menu, X, Search,
  ChevronDown, LogOut, LayoutDashboard, Leaf
} from 'lucide-react';

export default function Navbar() {
  const t = useTranslations('nav');
  const locale = useLocale();
  const { user, logout } = useAuth();
  const { count } = useCart();
  const router = useRouter();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handler);
    return () => window.removeEventListener('scroll', handler);
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/${locale}/search?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  const switchLocale = () => {
    const newLocale = locale === 'en' ? 'az' : 'en';
    const segments = pathname.split('/');
    segments[1] = newLocale;
    router.push(segments.join('/'));
  };

  const handleLogout = () => {
    logout();
    router.push(`/${locale}`);
    setUserMenuOpen(false);
  };

  return (
    <header style={{ backgroundColor: '#162b19', borderBottom: '1px solid rgba(232,160,32,0.15)' }}>
      <nav className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
        {/* Logo */}
        <Link href={`/${locale}`} className="flex items-center gap-2">
          <div style={{ backgroundColor: '#e8a020', borderRadius: '8px', width: '32px', height: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <span style={{ fontSize: '18px' }}>🌾</span>
          </div>
          <span style={{ fontFamily: "'Playfair Display', Georgia, serif", fontWeight: 700, fontSize: '18px', color: '#f5ede0', textDecoration: 'none' }}>Bağımdan</span>
        </Link>

        {/* Nav Links */}
        <div style={{ display: 'flex', gap: '36px' }}>
          <Link href={`/${locale}/products`} style={{ color: '#f5ede0', fontSize: '14px', fontWeight: 500, textDecoration: 'none', transition: 'color 0.2s' }} onMouseEnter={(e) => e.target.style.color = '#e8a020'} onMouseLeave={(e) => e.target.style.color = '#f5ede0'}>Marketplace</Link>
          <Link href={`/${locale}/farms`} style={{ color: '#f5ede0', fontSize: '14px', fontWeight: 500, textDecoration: 'none', transition: 'color 0.2s' }} onMouseEnter={(e) => e.target.style.color = '#e8a020'} onMouseLeave={(e) => e.target.style.color = '#f5ede0'}>Farmers</Link>
          <Link href={`/${locale}/subscriptions`} style={{ color: '#f5ede0', fontSize: '14px', fontWeight: 500, textDecoration: 'none', transition: 'color 0.2s' }} onMouseEnter={(e) => e.target.style.color = '#e8a020'} onMouseLeave={(e) => e.target.style.color = '#f5ede0'}>How It Works</Link>
          <Link href={`/${locale}/promotions`} style={{ color: '#f5ede0', fontSize: '14px', fontWeight: 500, textDecoration: 'none', transition: 'color 0.2s' }} onMouseEnter={(e) => e.target.style.color = '#e8a020'} onMouseLeave={(e) => e.target.style.color = '#f5ede0'}>Promotions</Link>
        </div>

        {/* Right Section */}
        <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
          {/* Language Toggle */}
          <div style={{ backgroundColor: 'transparent', borderRadius: '12px', padding: '6px', display: 'flex', alignItems: 'center', gap: '4px', border: '1px solid rgba(232,160,32,0.3)' }}>
            <button onClick={() => router.push(`/en${pathname.substring(3)}`)} style={{ fontSize: '12px', fontWeight: 700, padding: '4px 10px', borderRadius: '8px', backgroundColor: locale === 'en' ? '#e8a020' : 'transparent', color: locale === 'en' ? '#162b19' : '#c4b89f', border: 'none', cursor: 'pointer', transition: 'all 0.2s' }}>EN</button>
            <button onClick={() => router.push(`/az${pathname.substring(3)}`)} style={{ fontSize: '12px', fontWeight: 700, padding: '4px 10px', borderRadius: '8px', backgroundColor: locale === 'az' ? '#e8a020' : 'transparent', color: locale === 'az' ? '#162b19' : '#c4b89f', border: 'none', cursor: 'pointer', transition: 'all 0.2s' }}>AZ</button>
          </div>

          {user ? (
            <>
              <Link href={`/${locale}/wishlist`} aria-label="Wishlist" style={{ color: '#f5ede0', display: 'flex' }}>
                <Heart className="w-5 h-5" />
              </Link>
              <Link href={`/${locale}/cart`} aria-label="Cart" style={{ color: '#f5ede0', display: 'flex', position: 'relative' }}>
                <ShoppingCart className="w-5 h-5" />
                {count > 0 && (
                  <span style={{ position: 'absolute', top: '-9px', right: '-10px', minWidth: '17px', height: '17px', borderRadius: '9px', background: '#e8a020', color: '#162b19', fontSize: '10px', fontWeight: 800, display: 'grid', placeItems: 'center' }}>
                    {count}
                  </span>
                )}
              </Link>
              <div style={{ position: 'relative' }}>
                <button
                  onClick={() => setUserMenuOpen((open) => !open)}
                  aria-label="Account menu"
                  style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#f5ede0', background: 'transparent', border: 0, cursor: 'pointer' }}
                >
                  <User className="w-5 h-5" />
                  <ChevronDown className="w-4 h-4" />
                </button>
                {userMenuOpen && (
                  <div style={{ position: 'absolute', right: 0, top: '34px', zIndex: 50, width: '220px', padding: '10px', borderRadius: '10px', background: '#fff', color: '#1f2937', boxShadow: '0 12px 30px rgba(0,0,0,.25)' }}>
                    <p style={{ padding: '6px 10px', fontSize: '13px', fontWeight: 700 }}>{user.first_name || user.email}</p>
                    {user.role === 'admin' && <Link className="block px-2 py-2 text-sm hover:bg-gray-50 rounded" href={`/${locale}/admin`}>Admin dashboard</Link>}
                    {user.role === 'farmer' && <Link className="block px-2 py-2 text-sm hover:bg-gray-50 rounded" href={`/${locale}/farmer`}>Farmer dashboard</Link>}
                    <Link className="block px-2 py-2 text-sm hover:bg-gray-50 rounded" href={`/${locale}/orders`}>Orders</Link>
                    <Link className="block px-2 py-2 text-sm hover:bg-gray-50 rounded" href={`/${locale}/pre-orders`}>Pre-orders</Link>
                    <Link className="block px-2 py-2 text-sm hover:bg-gray-50 rounded" href={`/${locale}/dashboard/gift-cards`}>Gift cards</Link>
                    <Link className="block px-2 py-2 text-sm hover:bg-gray-50 rounded" href={`/${locale}/dashboard/notifications`}>Stock alerts</Link>
                    <button onClick={handleLogout} className="w-full text-left px-2 py-2 text-sm text-red-600 hover:bg-red-50 rounded">Log out</button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              <Link href={`/${locale}/login`} style={{ color: '#f5ede0', fontSize: '13px', textDecoration: 'none' }}>Log in</Link>
              <Link href={`/${locale}/register`} style={{ backgroundColor: '#e8a020', color: '#162b19', fontWeight: 700, fontSize: '13px', padding: '8px 18px', borderRadius: '6px', textDecoration: 'none', transition: 'all 0.2s', display: 'inline-block' }} onMouseEnter={(e) => e.target.style.backgroundColor = '#d49015'} onMouseLeave={(e) => e.target.style.backgroundColor = '#e8a020'}>Join Free</Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}
