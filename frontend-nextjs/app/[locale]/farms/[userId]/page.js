'use client';
import { useState, useEffect } from 'react';
import { useLocale } from 'next-intl';
import { useParams } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { stores as storesApi, products as productsApi, mediaUrl } from '../../../../lib/api';
import ProductCard from '../../../../components/ProductCard';
import { MapPin, Star, CheckCircle2, Mail, MessageCircle, Phone } from 'lucide-react';

const copy = {
  en: { notFound: 'Seller not found', verified: 'Verified Seller', reviews: 'reviews', listings: 'listings', noContact: 'This seller has not published contact details yet.', from: 'Listings from', empty: 'No active listings yet.' },
  az: { notFound: 'Satıcı tapılmadı', verified: 'Təsdiqlənmiş satıcı', reviews: 'rəy', listings: 'elan', noContact: 'Bu satıcı hələ əlaqə məlumatlarını dərc etməyib.', from: 'Bu satıcının elanları:', empty: 'Hələ aktiv elan yoxdur.' },
  ru: { notFound: 'Продавец не найден', verified: 'Проверенный продавец', reviews: 'отзывов', listings: 'объявлений', noContact: 'Продавец пока не опубликовал контактные данные.', from: 'Объявления продавца', empty: 'Активных объявлений пока нет.' },
};

export default function FarmProfilePage() {
  const locale = useLocale();
  const text = copy[locale] || copy.en;
  const { userId } = useParams();
  const [farm, setFarm] = useState(null);
  const [farmProducts, setFarmProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      storesApi.get(userId),
      productsApi.list({ farmer_id: userId, limit: 20 }),
    ]).then(([farmRes, prodRes]) => {
      setFarm(farmRes.data);
      setFarmProducts(prodRes.data.products);
    }).catch(() => {}).finally(() => setLoading(false));
  }, [userId]);

  if (loading) return <div className="max-w-5xl mx-auto px-4 py-8 animate-pulse"><div className="h-40 bg-gray-200 rounded-2xl" /></div>;
  if (!farm) return <div className="text-center py-16 text-gray-400">{text.notFound}</div>;
  const whatsapp = String(farm.contact_phone || '').replace(/\D/g, '');
  const telephone = String(farm.contact_phone || '').replace(/[^\d+]/g, '');

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Farm header */}
      <div className="card p-6 mb-8">
        <div className="flex items-start gap-5">
          <div className="relative w-20 h-20 rounded-2xl bg-primary-100 flex items-center justify-center text-4xl overflow-hidden flex-shrink-0">
            {farm.profile_image ? (
              <Image
                src={mediaUrl(farm.profile_image)}
                alt={farm.farm_name}
                fill
                sizes="80px"
                className="object-cover"
              />
            ) : '🌾'}
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-2xl font-bold">{farm.farm_name}</h1>
              {farm.is_verified && (
                <span className="badge-verified text-sm"><CheckCircle2 className="w-3.5 h-3.5" /> {text.verified}</span>
              )}
            </div>
            {farm.farm_location && (
              <p className="text-gray-500 flex items-center gap-1 mt-1 text-sm">
                <MapPin className="w-3.5 h-3.5" /> {farm.farm_location}
              </p>
            )}
            <div className="flex items-center gap-4 text-sm text-gray-600 mt-2">
              {parseFloat(farm.avg_rating) > 0 && (
                <span className="flex items-center gap-1">
                  <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                  {parseFloat(farm.avg_rating).toFixed(1)} ({farm.review_count} {text.reviews})
                </span>
              )}
              <span>{farm.product_count} {text.listings}</span>
            </div>
            {farm.farm_description && <p className="text-gray-600 mt-3 text-sm">{farm.farm_description}</p>}
            {farm.farm_bio && <p className="text-gray-500 mt-2 text-sm italic">{farm.farm_bio}</p>}
            <div className="flex flex-wrap gap-2 mt-4">
              {farm.contact_phone && (
                <a href={`tel:${telephone}`} className="btn-primary gap-2 text-sm">
                  <Phone className="w-4 h-4" /> {farm.contact_phone}
                </a>
              )}
              {whatsapp && (
                <a
                  href={`https://wa.me/${whatsapp}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-outline gap-2 text-sm"
                >
                  <MessageCircle className="w-4 h-4" /> WhatsApp
                </a>
              )}
              {farm.contact_email && (
                <a href={`mailto:${farm.contact_email}`} className="btn-outline gap-2 text-sm">
                  <Mail className="w-4 h-4" /> {farm.contact_email}
                </a>
              )}
            </div>
            {!farm.contact_phone && !farm.contact_email && (
              <p className="mt-4 text-sm text-amber-800 bg-amber-50 rounded-lg px-3 py-2">
                {text.noContact}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Listings */}
      <h2 className="text-xl font-bold mb-4">{text.from} {farm.farm_name}</h2>
      {farmProducts.length === 0 ? (
        <div className="text-center py-10 text-gray-600">{text.empty}</div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
          {farmProducts.map(p => <ProductCard key={p.id} product={p} />)}
        </div>
      )}
    </div>
  );
}
