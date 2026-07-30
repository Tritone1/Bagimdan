'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useLocale } from 'next-intl';
import { Heart, MessageCircle, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { useAuth } from '../../../context/AuthContext';
import { mediaUrl, wishlist as wishlistApi } from '../../../lib/api';
import { localizedUnit } from '../../../lib/localization';

const copy = {
  en: { removed: 'Removed from saved listings', removeError: 'Could not remove listing', signIn: 'Sign in to view saved listings', title: 'Saved Listings', empty: 'You have no saved listings.', browse: 'Browse listings', contact: 'Contact', remove: 'Remove saved listing' },
  az: { removed: 'Elan saxlanılanlardan silindi', removeError: 'Elanı silmək mümkün olmadı', signIn: 'Saxlanılan elanlara baxmaq üçün daxil olun', title: 'Saxlanılan elanlar', empty: 'Saxlanılan elanınız yoxdur.', browse: 'Elanlara bax', contact: 'Əlaqə', remove: 'Saxlanılan elanı sil' },
  ru: { removed: 'Объявление удалено из сохранённых', removeError: 'Не удалось удалить объявление', signIn: 'Войдите, чтобы посмотреть сохранённые объявления', title: 'Сохранённые объявления', empty: 'У вас нет сохранённых объявлений.', browse: 'Смотреть объявления', contact: 'Связаться', remove: 'Удалить сохранённое объявление' },
};

export default function SavedListingsPage() {
  const locale = useLocale();
  const text = copy[locale] || copy.en;
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    wishlistApi.get()
      .then(response => setItems(response.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user]);

  const handleRemove = async (productId) => {
    try {
      await wishlistApi.remove(productId);
      setItems(current => current.filter(item => item.product_id !== productId));
      toast.success(text.removed);
    } catch (error) {
      toast.error(error.response?.data?.error || text.removeError);
    }
  };

  if (!user) {
    return (
      <div className="text-center py-16">
        <Link href={`/${locale}/login`} className="btn-primary">{text.signIn}</Link>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-2">
        <Heart className="w-6 h-6 text-red-500 fill-red-500" />
        {text.title} ({items.length})
      </h1>

      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map(item => <div key={item} className="card animate-pulse aspect-square" />)}
        </div>
      ) : items.length === 0 ? (
        <div className="text-center py-16 text-gray-600">
          <Heart className="w-12 h-12 mx-auto mb-3 text-gray-400" />
          <p>{text.empty}</p>
          <Link href={`/${locale}/products`} className="btn-primary mt-4">{text.browse}</Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {items.map(item => (
            <article key={item.id} className="card group">
              <Link href={`/${locale}/products/${item.product_id}`} className="relative block aspect-square bg-gray-100">
                {item.image_url ? (
                  <Image src={mediaUrl(item.image_url)} alt={item.name} fill className="object-cover group-hover:scale-105 transition-transform" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-4xl">🌾</div>
                )}
              </Link>
              <div className="p-3">
                <p className="text-xs text-primary-700 mb-0.5">{item.farm_name}</p>
                <Link href={`/${locale}/products/${item.product_id}`} className="font-medium text-sm text-gray-900 hover:text-primary-700 line-clamp-2">
                  {item.name}
                </Link>
                <p className="text-sm font-bold text-gray-900 mt-1">
                  ₼{Number(item.price || 0).toFixed(2)} / {localizedUnit(item.unit, locale)}
                </p>
                <div className="flex gap-2 mt-2">
                  <Link href={`/${locale}/products/${item.product_id}`} className="flex-1 flex items-center justify-center gap-1 text-xs bg-primary-600 text-white rounded-xl py-1.5 hover:bg-primary-700">
                    <MessageCircle className="w-3.5 h-3.5" /> {text.contact}
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleRemove(item.product_id)}
                    aria-label={text.remove}
                    className="p-1.5 text-gray-500 hover:text-red-600 rounded-xl hover:bg-red-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
