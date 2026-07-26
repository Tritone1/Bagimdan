import { useState } from 'react'
import './index.css'

const NAV_LINKS = ['Marketplace', 'Farmers', 'How It Works', 'Regions']

const CATEGORIES = [
  { az: 'Meyvələr', en: 'Fruits', emoji: '🍎', count: 142, color: '#c45c26' },
  { az: 'Tərəvəzlər', en: 'Vegetables', emoji: '🥕', count: 218, color: '#2f7a35' },
  { az: 'Taxıllar', en: 'Grains', emoji: '🌾', count: 67, color: '#b87c18' },
  { az: 'Süd məhsulları', en: 'Dairy', emoji: '🥛', count: 43, color: '#4a7a8a' },
  { az: 'Göyərti', en: 'Herbs', emoji: '🌿', count: 89, color: '#2d6b3a' },
  { az: 'Quru meyvə', en: 'Nuts & Dry Fruits', emoji: '🫘', count: 56, color: '#7a4f2a' },
]

const PRODUCTS = [
  {
    id: 1,
    name: 'Pomegranates',
    az: 'Nar',
    farmer: 'Əli Hüseynov',
    region: 'Goychay',
    price: '3.50',
    unit: 'kg',
    badge: 'Seasonal',
    badgeColor: '#c45c26',
    img: 'https://images.unsplash.com/photo-1609780447631-05b93e5a88ea?w=480&h=360&fit=crop&auto=format',
    organic: true,
  },
  {
    id: 2,
    name: 'Fresh Tomatoes',
    az: 'Pomidor',
    farmer: 'Günel Məmmədova',
    region: 'Absheron',
    price: '1.20',
    unit: 'kg',
    badge: 'Best Seller',
    badgeColor: '#e8a020',
    img: 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=480&h=360&fit=crop&auto=format',
    organic: false,
  },
  {
    id: 3,
    name: 'Seasonal Mix',
    az: 'Mövsüm Dəsti',
    farmer: 'Rauf Quliyev',
    region: 'Shamkir',
    price: '0.80',
    unit: 'kg',
    badge: 'Farm Fresh',
    badgeColor: '#2f7a35',
    img: 'https://images.unsplash.com/photo-1566385101042-1a0aa0c1268c?w=480&h=360&fit=crop&auto=format',
    organic: true,
  },
  {
    id: 4,
    name: 'Market Produce Box',
    az: 'Bazar Qutusu',
    farmer: 'Aytən Rəsulova',
    region: 'Ganja',
    price: '12.00',
    unit: 'box',
    badge: 'Popular',
    badgeColor: '#7a4f2a',
    img: 'https://images.unsplash.com/photo-1488459716781-31db52582fe9?w=480&h=360&fit=crop&auto=format',
    organic: false,
  },
  {
    id: 5,
    name: 'Apples & Pears',
    az: 'Alma və Armud',
    farmer: 'Namiq Babayev',
    region: 'Sheki',
    price: '2.00',
    unit: 'kg',
    badge: 'Organic',
    badgeColor: '#2f7a35',
    img: 'https://images.unsplash.com/photo-1609780447631-05b93e5a88ea?w=480&h=360&fit=crop&auto=format',
    organic: true,
  },
  {
    id: 6,
    name: 'Fresh Greens Bundle',
    az: 'Göyərti Dəsti',
    farmer: 'Leyla Əliyeva',
    region: 'Lankaran',
    price: '4.50',
    unit: 'bundle',
    badge: 'Local',
    badgeColor: '#4a7a8a',
    img: 'https://images.unsplash.com/photo-1550989460-0adf9ea622e2?w=480&h=360&fit=crop&auto=format',
    organic: true,
  },
]

const FARMERS = [
  {
    name: 'Əli Hüseynov',
    en: 'Ali Huseynov',
    region: 'Goychay',
    specialty: 'Pomegranates & Stone Fruits',
    years: 15,
    rating: 4.9,
    reviews: 128,
    products: 23,
    img: 'https://images.unsplash.com/photo-1645777622208-7dc5bf007ece?w=360&h=360&fit=crop&auto=format',
    verified: true,
  },
  {
    name: 'Günel Məmmədova',
    en: 'Gunel Mammadova',
    region: 'Absheron',
    specialty: 'Organic Vegetables',
    years: 8,
    rating: 4.8,
    reviews: 94,
    products: 31,
    img: 'https://images.unsplash.com/photo-1703750974723-0ee8b531431c?w=360&h=360&fit=crop&auto=format',
    verified: true,
  },
  {
    name: 'Rauf Quliyev',
    en: 'Rauf Guliyev',
    region: 'Shamkir',
    specialty: 'Grapes & Seasonal Produce',
    years: 22,
    rating: 4.9,
    reviews: 207,
    products: 18,
    img: 'https://images.unsplash.com/photo-1726760472569-6c74ac7b56ef?w=360&h=360&fit=crop&auto=format',
    verified: true,
  },
]

const TESTIMONIALS = [
  {
    quote:
      'Bağımdan connected me directly with buyers in Baku. My pomegranates now reach restaurant tables within 24 hours. No middleman, fair price.',
    name: 'Əli Hüseynov',
    role: 'Farmer, Goychay',
    type: 'farmer',
  },
  {
    quote:
      'I source all my restaurant vegetables through Bağımdan. The quality is exceptional and I know exactly where each product comes from.',
    name: 'Chef Murad Əsgərov',
    role: 'Executive Chef, Baku',
    type: 'buyer',
  },
  {
    quote:
      'As a small family farm, we struggled to reach customers. Now we have 40+ regular buyers and our income has doubled in one year.',
    name: 'Aytən Rəsulova',
    role: 'Farmer, Ganja',
    type: 'farmer',
  },
]

const STEPS = [
  {
    num: '01',
    title: 'Register Your Farm',
    az: 'Fermani qeydiyyatdan keçirin',
    desc: "Create your free farmer profile. Add your location, farm type, and the produce you grow across Azerbaijan's fertile regions.",
    icon: (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
      </svg>
    ),
  },
  {
    num: '02',
    title: 'List Your Produce',
    az: 'Məhsullarınızı siyahıya əlavə edin',
    desc: 'Upload photos, set prices per kilogram or bundle, and specify availability. Buyers across Azerbaijan can browse your listings instantly.',
    icon: (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
        <rect width="18" height="18" x="3" y="3" rx="2" />
        <path d="M3 9h18M9 21V9" />
      </svg>
    ),
  },
  {
    num: '03',
    title: 'Connect & Sell',
    az: 'Birləşin və satın',
    desc: 'Buyers contact you directly. Negotiate, agree on delivery, and receive payment. No commission, no barriers — just direct trade.',
    icon: (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
        <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
      </svg>
    ),
  },
]

const REGIONS = [
  { name: 'Baku', az: 'Bakı', farms: 48 },
  { name: 'Ganja', az: 'Gəncə', farms: 112 },
  { name: 'Shamkir', az: 'Şəmkir', farms: 89 },
  { name: 'Goychay', az: 'Göyçay', farms: 134 },
  { name: 'Sheki', az: 'Şəki', farms: 76 },
  { name: 'Lankaran', az: 'Lənkəran', farms: 95 },
  { name: 'Nakhchivan', az: 'Naxçıvan', farms: 67 },
  { name: 'Quba', az: 'Quba', farms: 88 },
]

function StarRating({ rating }: { rating: number }) {
  return (
    <div style={{ display: 'flex', gap: '2px' }}>
      {[1, 2, 3, 4, 5].map((s) => (
        <svg
          key={s}
          width="12"
          height="12"
          viewBox="0 0 24 24"
          fill={s <= Math.floor(rating) ? '#e8a020' : 'none'}
          stroke="#e8a020"
          strokeWidth="2"
        >
          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
        </svg>
      ))}
    </div>
  )
}

export default function App() {
  const [activeFilter, setActiveFilter] = useState('All')
  const [activeLang, setActiveLang] = useState<'en' | 'az'>('en')
  const [searchQuery, setSearchQuery] = useState('')
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [activeTestimonial, setActiveTestimonial] = useState(0)

  const filters = ['All', 'Fruits', 'Vegetables', 'Grains', 'Organic']

  return (
    <div
      style={{ fontFamily: "'DM Sans', system-ui, sans-serif" }}
      className="min-h-screen"
      onClick={() => mobileMenuOpen && setMobileMenuOpen(false)}
    >
      {/* ── NAVBAR ── */}
      <header
        style={{
          backgroundColor: 'rgba(22, 43, 25, 0.96)',
          backdropFilter: 'blur(12px)',
          borderBottom: '1px solid rgba(232,160,32,0.15)',
        }}
        className="fixed top-0 left-0 right-0 z-50"
      >
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div
              style={{ backgroundColor: '#e8a020', borderRadius: '8px' }}
              className="w-8 h-8 flex items-center justify-center"
            >
              <span style={{ fontSize: '18px' }}>🌾</span>
            </div>
            <span
              style={{
                fontFamily: "'Playfair Display', Georgia, serif",
                fontWeight: 700,
                fontSize: '20px',
                color: '#f5ede0',
              }}
            >
              Bağımdan
            </span>
          </div>

          <nav className="hidden md:flex items-center gap-8">
            {NAV_LINKS.map((link) => (
              <a
                key={link}
                href="#"
                style={{ color: '#c4b89f', fontSize: '14px', fontWeight: 500 }}
              >
                {link}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-3">
            <div
              style={{
                backgroundColor: '#243d28',
                borderRadius: '20px',
                padding: '3px',
                display: 'flex',
              }}
            >
              {(['en', 'az'] as const).map((lang) => (
                <button
                  key={lang}
                  onClick={() => setActiveLang(lang)}
                  style={{
                    backgroundColor: activeLang === lang ? '#e8a020' : 'transparent',
                    color: activeLang === lang ? '#162b19' : '#c4b89f',
                    fontWeight: 600,
                    fontSize: '12px',
                    padding: '6px 12px',
                    borderRadius: '18px',
                    border: 'none',
                    cursor: 'pointer',
                    transition: 'all 0.3s',
                  }}
                >
                  {lang.toUpperCase()}
                </button>
              ))}
            </div>
            <button
              style={{
                backgroundColor: '#e8a020',
                color: '#162b19',
                fontWeight: 600,
                fontSize: '13px',
                padding: '8px 18px',
                borderRadius: '8px',
                border: 'none',
                cursor: 'pointer',
              }}
              className="hidden md:block"
            >
              {activeLang === 'az' ? 'Qeydiyyat' : 'Join Free'}
            </button>
          </div>
        </div>
      </header>

      {/* ── HERO ── */}
      <section
        style={{
          background: 'linear-gradient(160deg, #162b19 0%, #1e3a22 50%, #162b19 100%)',
          paddingTop: '120px',
          paddingBottom: '80px',
        }}
      >
        <div className="max-w-7xl mx-auto px-6">
          <div className="max-w-2xl">
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                backgroundColor: 'rgba(232,160,32,0.12)',
                border: '1px solid rgba(232,160,32,0.3)',
                borderRadius: '20px',
                padding: '6px 14px',
                marginBottom: '24px',
              }}
            >
              <span style={{ fontSize: '13px', color: '#e8a020', fontWeight: 500 }}>
                🇦🇿 {activeLang === 'az' ? 'Azərbaycan Fermer Bazarı' : 'Azerbaijan Farmers Market'}
              </span>
            </div>

            <h1
              style={{
                fontFamily: "'Playfair Display', Georgia, serif",
                fontSize: 'clamp(40px, 6vw, 72px)',
                fontWeight: 900,
                lineHeight: 1.08,
                color: '#f5ede0',
                marginBottom: '12px',
              }}
            >
              {activeLang === 'az' ? 'Fermerdən' : 'From Farm'}
              <br />
              <span style={{ color: '#e8a020' }}>
                {activeLang === 'az' ? 'Birbaşa Sizə' : 'Directly to You'}
              </span>
            </h1>

            <p
              style={{
                color: '#c4b89f',
                fontSize: '18px',
                lineHeight: 1.7,
                marginBottom: '40px',
              }}
            >
              {activeLang === 'az'
                ? 'Azərbaycanın hər guşəsindən fermerlər birbaşa alıcılarla əlaqə qurur.'
                : "Connect directly with farmers across Azerbaijan's regions. No middlemen — just fresh produce at fair prices."}
            </p>

            {/* Search bar */}
            <div
              style={{
                display: 'flex',
                backgroundColor: '#243d28',
                border: '1px solid rgba(232,160,32,0.2)',
                borderRadius: '12px',
                overflow: 'hidden',
                marginBottom: '48px',
                maxWidth: '520px',
              }}
            >
              <div style={{ padding: '14px 16px', display: 'flex', alignItems: 'center' }}>
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#8a7d6a"
                  strokeWidth="2"
                >
                  <circle cx="11" cy="11" r="8" />
                  <path d="m21 21-4.35-4.35" />
                </svg>
              </div>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  activeLang === 'az'
                    ? 'Məhsul, fermer və ya rayon axtar...'
                    : 'Search produce, farmer, or region...'
                }
                style={{
                  flex: 1,
                  backgroundColor: 'transparent',
                  border: 'none',
                  outline: 'none',
                  color: '#f5ede0',
                  fontSize: '15px',
                  padding: '14px 0',
                }}
              />
              <button
                style={{
                  backgroundColor: '#e8a020',
                  color: '#162b19',
                  fontWeight: 600,
                  fontSize: '14px',
                  padding: '0 24px',
                  margin: '6px',
                  borderRadius: '8px',
                  border: 'none',
                  cursor: 'pointer',
                }}
              >
                {activeLang === 'az' ? 'Axtar' : 'Search'}
              </button>
            </div>

            {/* Stats */}
            <div className="flex flex-wrap gap-8">
              {[
                { num: '500+', label: activeLang === 'az' ? 'Aktiv Fermer' : 'Active Farmers' },
                { num: '8,500+', label: activeLang === 'az' ? 'Məhsul Siyahısı' : 'Product Listings' },
                { num: '60+', label: activeLang === 'az' ? 'Rayon' : 'Regions Covered' },
              ].map((stat) => (
                <div key={stat.label}>
                  <div
                    style={{
                      fontFamily: "'Playfair Display', Georgia, serif",
                      fontSize: '32px',
                      fontWeight: 700,
                      color: '#e8a020',
                    }}
                  >
                    {stat.num}
                  </div>
                  <div style={{ color: '#c4b89f', fontSize: '14px' }}>{stat.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── HOW IT WORKS ── */}
      <section style={{ backgroundColor: '#162b19', padding: '96px 0' }}>
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-16">
            <p
              style={{
                color: '#e8a020',
                fontSize: '13px',
                fontWeight: 600,
                letterSpacing: '2px',
                textTransform: 'uppercase',
                marginBottom: '12px',
              }}
            >
              {activeLang === 'az' ? 'Necə işləyir' : 'How It Works'}
            </p>
            <h2
              style={{
                fontFamily: "'Playfair Display', Georgia, serif",
                fontSize: 'clamp(28px, 4vw, 48px)',
                fontWeight: 700,
                color: '#f5ede0',
              }}
            >
              {activeLang === 'az' ? 'Üç addımda başlayın' : 'Start in Three Steps'}
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {STEPS.map((step, i) => (
              <div
                key={i}
                style={{
                  backgroundColor: '#1e3a22',
                  border: '1px solid rgba(232,160,32,0.12)',
                  borderRadius: '16px',
                  padding: '32px',
                }}
              >
                <div className="flex items-start gap-4 mb-6">
                  <div
                    style={{
                      backgroundColor: '#243d28',
                      borderRadius: '12px',
                      padding: '12px',
                      color: '#e8a020',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {step.icon}
                  </div>
                  <div>
                    <div
                      style={{
                        color: '#e8a020',
                        fontSize: '24px',
                        fontWeight: 700,
                        fontFamily: "'Playfair Display', Georgia, serif",
                      }}
                    >
                      {step.num}
                    </div>
                  </div>
                </div>
                <h3
                  style={{
                    fontFamily: "'Playfair Display', Georgia, serif",
                    fontSize: '20px',
                    fontWeight: 700,
                    color: '#f5ede0',
                    marginBottom: '12px',
                  }}
                >
                  {step.title}
                </h3>
                <p style={{ color: '#8a7d6a', fontSize: '14px', lineHeight: 1.7 }}>
                  {step.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CATEGORIES ── */}
      <section style={{ backgroundColor: '#1e3a22', padding: '80px 0' }}>
        <div className="max-w-7xl mx-auto px-6">
          <h2
            style={{
              fontFamily: "'Playfair Display', Georgia, serif",
              fontSize: 'clamp(24px, 3.5vw, 40px)',
              fontWeight: 700,
              color: '#f5ede0',
              marginBottom: '40px',
            }}
          >
            {activeLang === 'az' ? 'Kateqoriyalar' : 'Browse by Category'}
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {CATEGORIES.map((cat) => (
              <div
                key={cat.en}
                style={{
                  backgroundColor: '#243d28',
                  border: '1px solid rgba(255,255,255,0.06)',
                  borderRadius: '12px',
                  padding: '20px 16px',
                  textAlign: 'center',
                  cursor: 'pointer',
                  transition: 'all 0.3s',
                }}
              >
                <div style={{ fontSize: '36px', marginBottom: '10px' }}>{cat.emoji}</div>
                <div style={{ color: '#f5ede0', fontSize: '14px', fontWeight: 600 }}>
                  {activeLang === 'az' ? cat.az : cat.en}
                </div>
                <div style={{ color: '#8a7d6a', fontSize: '12px' }}>{cat.count} items</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── PRODUCT LISTINGS ── */}
      <section style={{ backgroundColor: '#162b19', padding: '96px 0' }}>
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 gap-6">
            <h2
              style={{
                fontFamily: "'Playfair Display', Georgia, serif",
                fontSize: 'clamp(24px, 3.5vw, 40px)',
                fontWeight: 700,
                color: '#f5ede0',
              }}
            >
              {activeLang === 'az' ? 'Bu həftənin ən yaxşıları' : "This Week's Best"}
            </h2>
            <div className="flex flex-wrap gap-2">
              {filters.map((f) => (
                <button
                  key={f}
                  onClick={() => setActiveFilter(f)}
                  style={{
                    backgroundColor: activeFilter === f ? '#e8a020' : '#1e3a22',
                    color: activeFilter === f ? '#162b19' : '#c4b89f',
                    fontWeight: 600,
                    fontSize: '13px',
                    padding: '8px 16px',
                    borderRadius: '20px',
                    border: `1px solid ${activeFilter === f ? '#e8a020' : 'rgba(232,160,32,0.2)'}`,
                    cursor: 'pointer',
                    transition: 'all 0.3s',
                  }}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {PRODUCTS.map((product) => (
              <div
                key={product.id}
                style={{
                  backgroundColor: '#1e3a22',
                  border: '1px solid rgba(255,255,255,0.06)',
                  borderRadius: '16px',
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    position: 'relative',
                    backgroundColor: '#243d28',
                    height: '200px',
                    overflow: 'hidden',
                  }}
                >
                  <img
                    src={product.img}
                    alt={product.name}
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      transition: 'transform 0.3s',
                    }}
                  />
                  <div
                    style={{
                      position: 'absolute',
                      top: '12px',
                      right: '12px',
                      backgroundColor: product.badgeColor,
                      color: product.badgeColor === '#e8a020' ? '#162b19' : '#f5ede0',
                      padding: '6px 12px',
                      borderRadius: '20px',
                      fontSize: '11px',
                      fontWeight: 600,
                    }}
                  >
                    {product.badge}
                  </div>
                  {product.organic && (
                    <div
                      style={{
                        position: 'absolute',
                        top: '12px',
                        left: '12px',
                        backgroundColor: 'rgba(22,43,25,0.8)',
                        color: '#2f7a35',
                        padding: '4px 8px',
                        borderRadius: '12px',
                        fontSize: '10px',
                        fontWeight: 700,
                      }}
                    >
                      🍃 Organic
                    </div>
                  )}
                </div>
                <div style={{ padding: '20px' }}>
                  <h3 style={{ color: '#f5ede0', fontSize: '16px', fontWeight: 600, marginBottom: '4px' }}>
                    {activeLang === 'az' ? product.az : product.name}
                  </h3>
                  <p style={{ color: '#8a7d6a', fontSize: '12px', marginBottom: '12px' }}>
                    {product.farmer} • {product.region}
                  </p>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: '12px',
                    }}
                  >
                    <div>
                      <span style={{ color: '#e8a020', fontSize: '20px', fontWeight: 700 }}>
                        ₼{product.price}
                      </span>
                      <span style={{ color: '#8a7d6a', fontSize: '12px' }}>/{product.unit}</span>
                    </div>
                  </div>
                  <button
                    style={{
                      width: '100%',
                      backgroundColor: '#e8a020',
                      color: '#162b19',
                      fontWeight: 600,
                      fontSize: '13px',
                      padding: '10px',
                      borderRadius: '8px',
                      border: 'none',
                      cursor: 'pointer',
                      transition: 'all 0.3s',
                    }}
                  >
                    {activeLang === 'az' ? 'Fərmərlə Əlaqə' : 'Contact Farmer'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── FARMERS CTA BANNER ── */}
      <section
        style={{
          background: 'linear-gradient(135deg, #c45c26 0%, #b87c18 50%, #e8a020 100%)',
          padding: '64px 0',
        }}
      >
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-8">
          <div>
            <h2
              style={{
                fontFamily: "'Playfair Display', Georgia, serif",
                fontSize: 'clamp(26px, 4vw, 48px)',
                fontWeight: 900,
                color: '#162b19',
                marginBottom: '12px',
              }}
            >
              {activeLang === 'az' ? 'Siz də fermersiniz?' : 'Are You a Farmer?'}
            </h2>
            <p style={{ color: 'rgba(22,43,25,0.75)', fontSize: '17px', maxWidth: '480px' }}>
              {activeLang === 'az'
                ? '500-dən çox fermerimizə qoşulun. Ücretsiz qeydiyyat.'
                : 'Join 500+ farmers already selling directly to buyers. Free registration, start today.'}
            </p>
          </div>
          <button
            style={{
              backgroundColor: '#162b19',
              color: '#e8a020',
              fontWeight: 700,
              fontSize: '15px',
              padding: '14px 32px',
              borderRadius: '10px',
              border: 'none',
              cursor: 'pointer',
              whiteSpace: 'nowrap',
            }}
          >
            {activeLang === 'az' ? 'Fermer kimi qeydiyyat' : 'Register as Farmer'}
          </button>
        </div>
      </section>

      {/* ── FEATURED FARMERS ── */}
      <section style={{ backgroundColor: '#1e3a22', padding: '96px 0' }}>
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-16">
            <h2
              style={{
                fontFamily: "'Playfair Display', Georgia, serif",
                fontSize: 'clamp(28px, 4vw, 48px)',
                fontWeight: 700,
                color: '#f5ede0',
              }}
            >
              {activeLang === 'az' ? 'Öncü Fermerlər' : 'Meet Our Growers'}
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {FARMERS.map((farmer) => (
              <div
                key={farmer.en}
                style={{
                  backgroundColor: '#243d28',
                  border: '1px solid rgba(255,255,255,0.06)',
                  borderRadius: '20px',
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    height: '180px',
                    position: 'relative',
                    overflow: 'hidden',
                  }}
                >
                  <img
                    src={farmer.img}
                    alt={farmer.name}
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                    }}
                  />
                  {farmer.verified && (
                    <div
                      style={{
                        position: 'absolute',
                        top: '12px',
                        right: '12px',
                        backgroundColor: 'rgba(22,43,25,0.9)',
                        border: '2px solid #e8a020',
                        borderRadius: '50%',
                        width: '32px',
                        height: '32px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '16px',
                      }}
                    >
                      ✓
                    </div>
                  )}
                </div>
                <div style={{ padding: '20px' }}>
                  <h3 style={{ color: '#f5ede0', fontSize: '18px', fontWeight: 600, marginBottom: '4px' }}>
                    {farmer.name}
                  </h3>
                  <p style={{ color: '#8a7d6a', fontSize: '12px', marginBottom: '12px' }}>
                    {farmer.specialty}
                  </p>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: '12px',
                      paddingBottom: '12px',
                      borderBottom: '1px solid rgba(255,255,255,0.06)',
                    }}
                  >
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                      <StarRating rating={farmer.rating} />
                      <span style={{ color: '#e8a020', fontSize: '12px', fontWeight: 600 }}>
                        {farmer.rating}
                      </span>
                    </div>
                    <span style={{ color: '#8a7d6a', fontSize: '12px' }}>
                      {farmer.reviews} {activeLang === 'az' ? 'rəy' : 'reviews'}
                    </span>
                  </div>
                  <div style={{ display: 'flex', gap: '12px', fontSize: '13px', color: '#c4b89f' }}>
                    <div>
                      <div style={{ color: '#e8a020', fontWeight: 700 }}>{farmer.years}</div>
                      <div style={{ color: '#8a7d6a', fontSize: '11px' }}>
                        {activeLang === 'az' ? 'il' : 'years'}
                      </div>
                    </div>
                    <div>
                      <div style={{ color: '#e8a020', fontWeight: 700 }}>{farmer.products}</div>
                      <div style={{ color: '#8a7d6a', fontSize: '11px' }}>
                        {activeLang === 'az' ? 'məhsul' : 'products'}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── REGIONS ── */}
      <section style={{ backgroundColor: '#162b19', padding: '80px 0' }}>
        <div className="max-w-7xl mx-auto px-6">
          <h2
            style={{
              fontFamily: "'Playfair Display', Georgia, serif",
              fontSize: 'clamp(24px, 3.5vw, 40px)',
              fontWeight: 700,
              color: '#f5ede0',
              textAlign: 'center',
              marginBottom: '48px',
            }}
          >
            {activeLang === 'az' ? 'Bütün Azərbaycandan fermerlər' : 'Farmers Across Azerbaijan'}
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {REGIONS.map((region) => (
              <div
                key={region.name}
                style={{
                  backgroundColor: '#1e3a22',
                  border: '1px solid rgba(255,255,255,0.06)',
                  borderRadius: '12px',
                  padding: '20px',
                  textAlign: 'center',
                }}
              >
                <div
                  style={{
                    fontFamily: "'Playfair Display', Georgia, serif",
                    fontSize: '28px',
                    fontWeight: 700,
                    color: '#e8a020',
                    marginBottom: '4px',
                  }}
                >
                  {region.farms}
                </div>
                <div style={{ color: '#f5ede0', fontSize: '14px', fontWeight: 600, marginBottom: '4px' }}>
                  {region.name}
                </div>
                <div style={{ color: '#8a7d6a', fontSize: '12px' }}>
                  {activeLang === 'az' ? 'fermer' : 'farms'}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── TESTIMONIALS ── */}
      <section style={{ backgroundColor: '#1e3a22', padding: '96px 0' }}>
        <div className="max-w-4xl mx-auto px-6">
          <h2
            style={{
              fontFamily: "'Playfair Display', Georgia, serif",
              fontSize: 'clamp(24px, 3.5vw, 40px)',
              fontWeight: 700,
              color: '#f5ede0',
              textAlign: 'center',
              marginBottom: '48px',
            }}
          >
            {activeLang === 'az' ? 'İnsanlar nə deyir' : 'What People Are Saying'}
          </h2>
          <div
            style={{
              backgroundColor: '#243d28',
              border: '1px solid rgba(232,160,32,0.15)',
              borderRadius: '20px',
              padding: '48px',
              textAlign: 'center',
            }}
          >
            <p
              style={{
                fontFamily: "'Playfair Display', Georgia, serif",
                fontSize: 'clamp(17px, 2.5vw, 22px)',
                color: '#f5ede0',
                lineHeight: 1.7,
                fontStyle: 'italic',
                marginBottom: '32px',
              }}
            >
              "{TESTIMONIALS[activeTestimonial].quote}"
            </p>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '12px',
                backgroundColor: 'rgba(232,160,32,0.1)',
                borderRadius: '40px',
                padding: '10px 20px',
              }}
            >
              <div
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '50%',
                  backgroundColor: '#e8a020',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#162b19',
                  fontWeight: 700,
                }}
              >
                {TESTIMONIALS[activeTestimonial].name.charAt(0)}
              </div>
              <div style={{ textAlign: 'left' }}>
                <div style={{ color: '#f5ede0', fontSize: '14px', fontWeight: 600 }}>
                  {TESTIMONIALS[activeTestimonial].name}
                </div>
                <div style={{ color: '#8a7d6a', fontSize: '12px' }}>
                  {TESTIMONIALS[activeTestimonial].role}
                </div>
              </div>
            </div>
            <div className="flex justify-center gap-2 mt-8">
              {TESTIMONIALS.map((_, i) => (
                <button
                  key={i}
                  onClick={() => setActiveTestimonial(i)}
                  style={{
                    width: '10px',
                    height: '10px',
                    borderRadius: '50%',
                    backgroundColor: activeTestimonial === i ? '#e8a020' : '#2f5234',
                    border: 'none',
                    cursor: 'pointer',
                    transition: 'all 0.3s',
                  }}
                />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── FOOTER ── */}
      <footer
        style={{
          backgroundColor: '#0f1f11',
          borderTop: '1px solid rgba(255,255,255,0.05)',
          padding: '64px 0 32px',
        }}
      >
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-12 mb-12">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <div
                  style={{
                    backgroundColor: '#e8a020',
                    borderRadius: '8px',
                    width: '32px',
                    height: '32px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '18px',
                  }}
                >
                  🌾
                </div>
                <span
                  style={{
                    fontFamily: "'Playfair Display', Georgia, serif",
                    fontWeight: 700,
                    fontSize: '20px',
                    color: '#f5ede0',
                  }}
                >
                  Bağımdan
                </span>
              </div>
              <p style={{ color: '#8a7d6a', fontSize: '14px', lineHeight: 1.7, marginBottom: '8px' }}>
                Connecting Azerbaijani farmers directly with buyers since 2024.
              </p>
              <div style={{ color: '#8a7d6a', fontSize: '13px' }}>🇦🇿 Baku, Azerbaijan</div>
            </div>
            {[
              { title: 'Platform', links: ['Marketplace', 'For Farmers', 'For Buyers', 'Pricing'] },
              { title: 'Regions', links: ['Baku', 'Ganja', 'Shamkir', 'Lankaran'] },
              { title: 'Company', links: ['About Us', 'Contact', 'Blog', 'Careers'] },
            ].map((col) => (
              <div key={col.title}>
                <h4 style={{ color: '#f5ede0', fontSize: '14px', fontWeight: 700, marginBottom: '16px' }}>
                  {col.title}
                </h4>
                {col.links.map((link) => (
                  <a
                    key={link}
                    href="#"
                    style={{
                      display: 'block',
                      color: '#8a7d6a',
                      fontSize: '13px',
                      marginBottom: '10px',
                      textDecoration: 'none',
                      transition: 'color 0.3s',
                    }}
                  >
                    {link}
                  </a>
                ))}
              </div>
            ))}
          </div>
          <div
            style={{
              borderTop: '1px solid rgba(255,255,255,0.05)',
              paddingTop: '24px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '12px',
            }}
          >
            <p style={{ color: '#8a7d6a', fontSize: '13px' }}>© 2024 Bağımdan. All rights reserved.</p>
            <div className="flex gap-6">
              {['Privacy', 'Terms', 'Support'].map((link) => (
                <a
                  key={link}
                  href="#"
                  style={{ color: '#8a7d6a', fontSize: '13px', textDecoration: 'none' }}
                >
                  {link}
                </a>
              ))}
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}
