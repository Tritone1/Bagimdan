'use client'

import { useState } from 'react'
import { useLocale } from 'next-intl'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

const STEPS = [
  { num: '01', az: 'Qeydiyyatdan keçin', en: 'Register Your Farm', icon: '📋' },
  { num: '02', az: 'Məhsulları Əlavə Edin', en: 'List Your Products', icon: '📸' },
  { num: '03', az: 'Alıcılarla Əlaqə Qurun', en: 'Connect with Buyers', icon: '🤝' },
]

const CATEGORIES_SECTION = [
  { emoji: '🍎', en: 'Fruits', az: 'Meyvə' },
  { emoji: '🥕', en: 'Vegetables', az: 'Tərəvəz' },
  { emoji: '🌾', en: 'Grains', az: 'Taxıl' },
  { emoji: '🥛', en: 'Dairy', az: 'Süd' },
  { emoji: '🌿', en: 'Herbs', az: 'Ot' },
  { emoji: '🍯', en: 'Honey', az: 'Bal' },
]

const PRODUCTS = [
  { id: 1, name: 'Pomegranates', az: 'Nar', farmer: 'Əli Hüseynov', price: '3.50₼/kg', badge: 'Seasonal', img: '/images/orchard-produce.svg' },
  { id: 2, name: 'Fresh Tomatoes', az: 'Pomidor', farmer: 'Günel Məmmədova', price: '1.20₼/kg', badge: 'Best Seller', img: '/images/market-vegetables.svg' },
  { id: 3, name: 'Bell Peppers', az: 'Bolgar Bibər', farmer: 'Rauf Quliyev', price: '2.10₼/kg', badge: 'Organic', img: '/images/market-vegetables.svg' },
  { id: 4, name: 'Apples', az: 'Alma', farmer: 'Aytən Rəsulova', price: '2.50₼/kg', badge: 'Farm Fresh', img: '/images/orchard-produce.svg' },
  { id: 5, name: 'Carrots', az: 'Ləvəng', farmer: 'Adem Məmmədov', price: '0.85₼/kg', badge: 'Seasonal', img: '/images/market-vegetables.svg' },
  { id: 6, name: 'Cucumbers', az: 'Xiyar', farmer: 'Sevda Hüseynova', price: '1.30₼/kg', badge: 'Best Seller', img: '/images/market-vegetables.svg' },
]

const FARMERS = [
  { name: 'Əli Hüseynov', en: 'Ali Huseynov', region: 'Goychay', specialty: 'Pomegranates', years: 15, rating: 4.9, reviews: 128, products: 23, img: '/images/local-farmer.svg' },
  { name: 'Günel Məmmədova', en: 'Gunel Mammadova', region: 'Absheron', specialty: 'Vegetables', years: 8, rating: 4.8, reviews: 94, products: 31, img: '/images/local-farmer.svg' },
  { name: 'Rauf Quliyev', en: 'Rauf Guliyev', region: 'Shamkir', specialty: 'Grapes', years: 22, rating: 4.9, reviews: 207, products: 18, img: '/images/local-farmer.svg' },
]

const TESTIMONIALS = [
  { quote: "Bağımdan connected me directly with buyers in Baku. My pomegranates now reach restaurant tables within 24 hours.", name: 'Əli Hüseynov', role: 'Farmer, Goychay' },
  { quote: "I source all my restaurant vegetables through Bağımdan. The quality is exceptional and delivery is fast.", name: 'Chef Murad', role: 'Restaurant Owner' },
]

const REGIONS = [
  { name: 'Baku', az: 'Bakı', farms: 48 },
  { name: 'Ganja', az: 'Gəncə', farms: 112 },
  { name: 'Shamkir', az: 'Şəmkir', farms: 89 },
  { name: 'Goychay', az: 'Göyçay', farms: 134 },
  { name: 'Lahij', az: 'Lahij', farms: 67 },
  { name: 'Sheki', az: 'Şəki', farms: 156 },
  { name: 'Quba', az: 'Quba', farms: 92 },
  { name: 'Balakan', az: 'Balakan', farms: 78 },
]

export default function HomePage() {
  const locale = useLocale()
  const router = useRouter()
  const activeLang = locale === 'az' ? 'az' : 'en'
  const [searchQuery, setSearchQuery] = useState('')
  const [activeTestimonial, setActiveTestimonial] = useState(0)

  const handleSearch = (event) => {
    event.preventDefault()
    const query = searchQuery.trim()
    router.push(query ? `/${locale}/search?q=${encodeURIComponent(query)}` : `/${locale}/products`)
  }

  return (
    <div style={{ fontFamily: "'DM Sans', system-ui, sans-serif", backgroundColor: '#162b19', color: '#f5ede0' }} className="min-h-screen">
      {/* HERO SECTION */}
      <section style={{ background: 'linear-gradient(160deg, #162b19 0%, #1e3a22 50%, #162b19 100%)', paddingTop: '100px', paddingBottom: '80px', position: 'relative', overflow: 'hidden' }}>
        <div className="max-w-7xl mx-auto px-6">
          <div style={{ maxWidth: '600px', marginBottom: '60px' }}>
            <h1 style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: 'clamp(36px, 6vw, 64px)', fontWeight: 900, lineHeight: 1.1, marginBottom: '16px', letterSpacing: '-1px' }}>
              {activeLang === 'az' ? 'Fermerdən' : 'From Farm'}
              <br />
              <span style={{ color: '#e8a020' }}>
                {activeLang === 'az' ? 'Birbaşa Sizə' : 'Directly to You'}
              </span>
            </h1>
            <p style={{ color: '#c4b89f', fontSize: '15px', lineHeight: 1.7, marginBottom: '32px' }}>
              {activeLang === 'az' ? 'Azərbaycan fermerlərini alıcılarla birləşdiririk. Vasitəçisiz, ədalətli qiymət, təzə məhsul.' : "Connect directly with farmers across Azerbaijan. No middlemen — just fresh, honest produce at fair prices."}
            </p>
            <form onSubmit={handleSearch} style={{ display: 'flex', backgroundColor: '#243d28', border: '1px solid rgba(232,160,32,0.2)', borderRadius: '12px', overflow: 'hidden', maxWidth: '480px' }}>
              <input value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} type="search" placeholder={activeLang === 'az' ? 'Məhsul axtar...' : 'Search products...'} style={{ flex: 1, backgroundColor: 'transparent', border: 'none', outline: 'none', color: '#f5ede0', fontSize: '14px', padding: '12px 16px' }} />
              <button type="submit" style={{ backgroundColor: '#e8a020', color: '#162b19', fontWeight: 600, fontSize: '13px', padding: '0 24px', border: 'none', cursor: 'pointer' }}>
                {activeLang === 'az' ? 'Axtar' : 'Search'}
              </button>
            </form>
          </div>

          {/* STATS */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            <div style={{ backgroundColor: 'rgba(232,160,32,0.1)', borderRadius: '12px', padding: '24px', border: '1px solid rgba(232,160,32,0.2)' }}>
              <div style={{ fontSize: '32px', fontFamily: "'Playfair Display', Georgia, serif", fontWeight: 700, color: '#e8a020', marginBottom: '4px' }}>500+</div>
              <div style={{ color: '#c4b89f', fontSize: '14px' }}>{activeLang === 'az' ? 'Fermer' : 'Farmers'}</div>
            </div>
            <div style={{ backgroundColor: 'rgba(232,160,32,0.1)', borderRadius: '12px', padding: '24px', border: '1px solid rgba(232,160,32,0.2)' }}>
              <div style={{ fontSize: '32px', fontFamily: "'Playfair Display', Georgia, serif", fontWeight: 700, color: '#e8a020', marginBottom: '4px' }}>12,000+</div>
              <div style={{ color: '#c4b89f', fontSize: '14px' }}>{activeLang === 'az' ? 'Məhsul' : 'Products'}</div>
            </div>
            <div style={{ backgroundColor: 'rgba(232,160,32,0.1)', borderRadius: '12px', padding: '24px', border: '1px solid rgba(232,160,32,0.2)' }}>
              <div style={{ fontSize: '32px', fontFamily: "'Playfair Display', Georgia, serif", fontWeight: 700, color: '#e8a020', marginBottom: '4px' }}>60+</div>
              <div style={{ color: '#c4b89f', fontSize: '14px' }}>{activeLang === 'az' ? 'Bölgə' : 'Regions'}</div>
            </div>
          </div>
        </div>
      </section>

      {/* START IN THREE STEPS */}
      <section style={{ backgroundColor: '#162b19', paddingTop: '80px', paddingBottom: '80px' }}>
        <div className="max-w-7xl mx-auto px-6">
          <h2 style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: '40px', fontWeight: 700, textAlign: 'center', marginBottom: '60px', color: '#f5ede0' }}>
            {activeLang === 'az' ? 'Üç Addımda Başlayın' : 'Start in Three Steps'}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {STEPS.map((step) => (
              <div key={step.num} style={{ backgroundColor: '#243d28', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '16px', padding: '40px 32px', textAlign: 'center' }}>
                <div style={{ fontSize: '48px', marginBottom: '24px' }}>{step.icon}</div>
                <div style={{ fontSize: '48px', fontFamily: "'Playfair Display', Georgia, serif", fontWeight: 700, color: '#e8a020', marginBottom: '16px' }}>{step.num}</div>
                <h3 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '12px' }}>
                  {activeLang === 'az' ? step.az : step.en}
                </h3>
                <p style={{ color: '#c4b89f', fontSize: '14px', lineHeight: 1.6 }}>
                  {activeLang === 'az' ? 'Qeydiyyatdan keçin və fərdi kabi-netwətinizdən istifadə edin' : 'Sign up and start selling from your dashboard'}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* EVERYTHING IN ONE PLACE */}
      <section style={{ backgroundColor: '#1e3a22', paddingTop: '80px', paddingBottom: '80px' }}>
        <div className="max-w-7xl mx-auto px-6">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '60px' }}>
            <h2 style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: '40px', fontWeight: 700 }}>
              {activeLang === 'az' ? 'Hər Şey Bir Yerdə' : 'Everything in One Place'}
            </h2>
            <Link href={`/${locale}/products`} style={{ color: '#e8a020', fontSize: '14px', fontWeight: 600, textDecoration: 'none' }}>
              {activeLang === 'az' ? 'Bütün Kataloq →' : 'View All →'}
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {CATEGORIES_SECTION.map((cat) => (
              <div key={cat.en} style={{ backgroundColor: '#243d28', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '12px', padding: '24px 16px', textAlign: 'center', cursor: 'pointer', transition: 'all 0.3s' }}>
                <div style={{ fontSize: '40px', marginBottom: '12px' }}>{cat.emoji}</div>
                <div style={{ fontSize: '13px', fontWeight: 600 }}>
                  {activeLang === 'az' ? cat.az : cat.en}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* THIS WEEK'S BEST */}
      <section style={{ backgroundColor: '#162b19', paddingTop: '80px', paddingBottom: '80px' }}>
        <div className="max-w-7xl mx-auto px-6">
          <h2 style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: '40px', fontWeight: 700, marginBottom: '60px' }}>
            {activeLang === 'az' ? 'Bu Həftənin Ən Yaxşıları' : "This Week's Best"}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {PRODUCTS.map((product) => (
              <div key={product.id} style={{ backgroundColor: '#243d28', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '16px', overflow: 'hidden', cursor: 'pointer' }}>
                <div style={{ position: 'relative', backgroundColor: '#2f5234', height: '220px', overflow: 'hidden' }}>
                  <img src={product.img} alt={product.name} style={{ width: '100%', height: '100%', objectFit: 'cover', transition: 'transform 0.4s' }} onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.08)'} onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'} />
                  <div style={{ position: 'absolute', top: '12px', right: '12px', backgroundColor: '#e8a020', color: '#162b19', fontSize: '12px', fontWeight: 700, padding: '6px 12px', borderRadius: '8px' }}>
                    {product.badge}
                  </div>
                </div>
                <div style={{ padding: '20px' }}>
                  <h3 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '8px' }}>
                    {activeLang === 'az' ? product.az : product.name}
                  </h3>
                  <div style={{ color: '#d7cbb7', fontSize: '13px', marginBottom: '12px' }}>{product.farmer}</div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: '18px', fontWeight: 700, color: '#e8a020' }}>{product.price}</span>
                    <button onClick={() => router.push(`/${locale}/products`)} style={{ backgroundColor: '#e8a020', color: '#162b19', fontSize: '12px', fontWeight: 700, padding: '6px 14px', borderRadius: '6px', border: 'none', cursor: 'pointer' }}>
                      {activeLang === 'az' ? 'Əlaqə' : 'Contact'}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ARE YOU A FARMER */}
      <section style={{ background: 'linear-gradient(90deg, #e8a020 0%, #d68919 100%)', paddingTop: '80px', paddingBottom: '80px' }}>
        <div className="max-w-7xl mx-auto px-6">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <h2 style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: '40px', fontWeight: 900, color: '#162b19', marginBottom: '12px' }}>
                {activeLang === 'az' ? 'Fermer Misiniz?' : 'Are You a Farmer?'}
              </h2>
              <p style={{ color: '#1a2b1d', fontSize: '16px', lineHeight: 1.6 }}>
                {activeLang === 'az' ? 'Məhsullarınızı doğrudan alıcılara satın ve daha çox qazanın' : 'Sell directly to buyers and earn more for your produce'}
              </p>
            </div>
            <div style={{ display: 'flex', gap: '12px' }}>
              <button onClick={() => router.push(`/${locale}/register?role=farmer`)} style={{ backgroundColor: '#162b19', color: '#e8a020', fontWeight: 700, fontSize: '14px', padding: '12px 28px', borderRadius: '8px', border: 'none', cursor: 'pointer' }}>
                {activeLang === 'az' ? 'Qeydiyyat' : 'Sign Up'}
              </button>
              <button onClick={() => router.push(`/${locale}/farms`)} style={{ backgroundColor: 'transparent', color: '#162b19', fontWeight: 700, fontSize: '14px', padding: '12px 28px', borderRadius: '8px', border: '2px solid #162b19', cursor: 'pointer' }}>
                {activeLang === 'az' ? 'Haqqında' : 'Learn More'}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* MEET OUR GROWERS */}
      <section style={{ backgroundColor: '#162b19', paddingTop: '80px', paddingBottom: '80px' }}>
        <div className="max-w-7xl mx-auto px-6">
          <h2 style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: '40px', fontWeight: 700, textAlign: 'center', marginBottom: '60px' }}>
            {activeLang === 'az' ? 'Fermərlərimizi Tanıyın' : 'Meet Our Growers'}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {FARMERS.map((farmer) => (
              <div key={farmer.en} style={{ backgroundColor: '#243d28', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '16px', overflow: 'hidden' }}>
                <div style={{ height: '200px', backgroundColor: '#2f5234', position: 'relative', overflow: 'hidden' }}>
                  <img src={farmer.img} alt={farmer.en} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                </div>
                <div style={{ padding: '24px' }}>
                  <h3 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '4px' }}>
                    {activeLang === 'az' ? farmer.name : farmer.en}
                  </h3>
                  <div style={{ color: '#d7cbb7', fontSize: '13px', marginBottom: '16px' }}>{farmer.region}</div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px' }}>
                    <div>
                      <div style={{ fontSize: '16px', fontWeight: 700, color: '#e8a020' }}>⭐ {farmer.rating}</div>
                      <div style={{ color: '#d7cbb7', fontSize: '12px' }}>{farmer.reviews} reviews</div>
                    </div>
                    <div>
                      <div style={{ fontSize: '16px', fontWeight: 700 }}>{farmer.products}</div>
                      <div style={{ color: '#d7cbb7', fontSize: '12px' }}>products</div>
                    </div>
                  </div>
                  <button onClick={() => router.push(`/${locale}/farms`)} style={{ width: '100%', backgroundColor: '#e8a020', color: '#162b19', fontWeight: 700, fontSize: '13px', padding: '10px', borderRadius: '8px', border: 'none', cursor: 'pointer' }}>
                    {activeLang === 'az' ? 'Bizimlə Tanış Ol' : 'View Farm'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FARMERS ACROSS AZERBAIJAN */}
      <section style={{ backgroundColor: '#1e3a22', paddingTop: '80px', paddingBottom: '80px' }}>
        <div className="max-w-7xl mx-auto px-6">
          <h2 style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: '40px', fontWeight: 700, textAlign: 'center', marginBottom: '60px' }}>
            {activeLang === 'az' ? 'Azərbaycan Üzrə Fermerlər' : 'Farmers Across Azerbaijan'}
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {REGIONS.map((region) => (
              <div key={region.name} style={{ backgroundColor: '#243d28', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '12px', padding: '28px', textAlign: 'center', cursor: 'pointer', transition: 'all 0.3s' }}>
                <div style={{ fontSize: '28px', marginBottom: '12px' }}>🌾</div>
                <h3 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '8px' }}>
                  {activeLang === 'az' ? region.az : region.name}
                </h3>
                <div style={{ color: '#e8a020', fontSize: '18px', fontWeight: 700 }}>{region.farms}</div>
                <div style={{ color: '#d7cbb7', fontSize: '12px' }}>{activeLang === 'az' ? 'fermer' : 'farms'}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* TESTIMONIALS */}
      <section style={{ backgroundColor: '#162b19', paddingTop: '80px', paddingBottom: '80px' }}>
        <div className="max-w-4xl mx-auto px-6">
          <h2 style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: '40px', fontWeight: 700, textAlign: 'center', marginBottom: '60px' }}>
            {activeLang === 'az' ? 'Nə Söyləyirlər' : 'What People Are Saying'}
          </h2>
          <div style={{ backgroundColor: '#243d28', border: '1px solid rgba(232,160,32,0.15)', borderRadius: '20px', padding: '48px 32px', textAlign: 'center' }}>
            <p style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: '20px', color: '#f5ede0', lineHeight: 1.8, fontStyle: 'italic', marginBottom: '32px' }}>
              &quot;{TESTIMONIALS[activeTestimonial].quote}&quot;
            </p>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '12px', backgroundColor: 'rgba(232,160,32,0.1)', borderRadius: '40px', padding: '12px 20px', marginBottom: '24px' }}>
              <div style={{ width: '36px', height: '36px', borderRadius: '50%', backgroundColor: '#e8a020', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#162b19', fontWeight: 700, fontSize: '16px' }}>
                {TESTIMONIALS[activeTestimonial].name.charAt(0)}
              </div>
              <div style={{ textAlign: 'left' }}>
                <div style={{ fontSize: '14px', fontWeight: 600 }}>
                  {TESTIMONIALS[activeTestimonial].name}
                </div>
                <div style={{ color: '#d7cbb7', fontSize: '12px' }}>{TESTIMONIALS[activeTestimonial].role}</div>
              </div>
            </div>
            <div className="flex justify-center gap-2">
              {TESTIMONIALS.map((_, i) => (
                <button key={i} onClick={() => setActiveTestimonial(i)} style={{ width: i === activeTestimonial ? '24px' : '8px', height: '8px', borderRadius: '4px', backgroundColor: i === activeTestimonial ? '#e8a020' : '#2f5234', transition: 'all 0.3s', border: 'none', cursor: 'pointer' }} />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* FINAL CTA */}
      <section style={{ background: 'linear-gradient(160deg, #162b19 0%, #1a3520 60%, #1e3a22 100%)', paddingTop: '120px', paddingBottom: '120px', textAlign: 'center' }}>
        <div className="max-w-3xl mx-auto px-6">
          <h2 style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: 'clamp(36px, 5vw, 56px)', fontWeight: 900, marginBottom: '24px' }}>
            {activeLang === 'az' ? 'Bu gün başlayın' : 'Start Today'}
            <br />
            <span style={{ color: '#e8a020' }}>
              {activeLang === 'az' ? 'Azərbaycanı yedizdirin' : 'Feed Azerbaijan'}
            </span>
          </h2>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button onClick={() => router.push(`/${locale}/register?role=farmer`)} style={{ backgroundColor: '#e8a020', color: '#162b19', fontWeight: 700, fontSize: '15px', padding: '14px 36px', borderRadius: '8px', border: 'none', cursor: 'pointer' }}>
              {activeLang === 'az' ? 'Fermer Ol' : 'Become a Farmer'}
            </button>
            <button onClick={() => router.push(`/${locale}/products`)} style={{ backgroundColor: 'transparent', color: '#f5ede0', fontWeight: 600, fontSize: '15px', padding: '14px 36px', borderRadius: '8px', border: '1px solid rgba(245,237,224,0.3)', cursor: 'pointer' }}>
              {activeLang === 'az' ? 'Alıcı Ol' : 'Browse Products'}
            </button>
          </div>
        </div>
      </section>
    </div>
  )
}
