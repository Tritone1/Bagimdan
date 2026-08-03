'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useLocale } from 'next-intl';
import { Calendar, Heart, Leaf, MapPin, MessageCircle, PackageSearch } from 'lucide-react';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { mediaUrl, wishlist as wishlistApi } from '../lib/api';
import { localizedUnit } from '../lib/localization';

const copy = {
  en: {
    signIn: 'Please sign in to save listings',
    removed: 'Listing removed from saved items',
    saved: 'Listing saved',
    updateError: 'Could not update saved listings',
    organic: 'Organic',
    seasonal: 'Seasonal',
    removeSaved: 'Remove from saved listings',
    save: 'Save listing',
    localSeller: 'Local seller',
    price: 'Advertised price',
    contact: 'Contact',
    wanted: 'BUY REQUEST',
    buyer: 'Buyer',
    targetPrice: 'Target price',
    openBudget: 'Open to offers',
    responses: 'responses',
  },
  az: {
    signIn: 'Elanları saxlamaq üçün satıcı hesabınıza daxil olun',
    removed: 'Elan saxlanılanlardan silindi',
    saved: 'Elan saxlanıldı',
    updateError: 'Saxlanılan elanları yeniləmək mümkün olmadı',
    organic: 'Orqanik',
    seasonal: 'Mövsümi',
    removeSaved: 'Saxlanılanlardan sil',
    save: 'Elanı saxla',
    localSeller: 'Yerli satıcı',
    price: 'Elan qiyməti',
    contact: 'Əlaqə',
    wanted: 'ALIŞ SORĞUSU',
    buyer: 'Alıcı',
    targetPrice: 'Hədəf qiymət',
    openBudget: 'Təkliflərə açıq',
    responses: 'cavab',
  },
  ru: {
    signIn: 'Войдите в аккаунт продавца, чтобы сохранять объявления',
    removed: 'Объявление удалено из сохранённых',
    saved: 'Объявление сохранено',
    updateError: 'Не удалось обновить сохранённые объявления',
    organic: 'Органический',
    seasonal: 'Сезонный',
    removeSaved: 'Удалить из сохранённых',
    save: 'Сохранить объявление',
    localSeller: 'Местный продавец',
    price: 'Цена в объявлении',
    contact: 'Связаться',
    wanted: 'ЗАПРОС НА ПОКУПКУ',
    buyer: 'Покупатель',
    targetPrice: 'Желаемая цена',
    openBudget: 'Ждет предложений',
    responses: 'ответов',
  },
};

export default function ProductCard({ product }) {
  const locale = useLocale();
  const text = copy[locale] || copy.en;
  const { user } = useAuth();
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const price = Number(product.price || 0);
  const isBuyRequest = product.listing_type === 'BUY';

  const handleSave = async (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (!user) {
      toast.error(text.signIn);
      return;
    }

    setSaving(true);
    try {
      if (saved) {
        await wishlistApi.remove(product.id);
        setSaved(false);
        toast.success(text.removed);
      } else {
        await wishlistApi.add(product.id);
        setSaved(true);
        toast.success(text.saved);
      }
    } catch (error) {
      toast.error(error.response?.data?.error || text.updateError);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Link href={`/${locale}/products/${product.id}`} className="card group hover:shadow-md transition-shadow">
      <div className="relative aspect-square bg-gray-100">
        {isBuyRequest ? (
          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-amber-50 to-orange-100 text-amber-900">
            <PackageSearch className="h-12 w-12" strokeWidth={1.5} />
            <span className="mt-2 rounded-full bg-amber-700 px-3 py-1 text-[11px] font-black tracking-wide text-white">{text.wanted}</span>
          </div>
        ) : product.image_url ? (
          <Image
            src={mediaUrl(product.image_url)}
            alt={product.name}
            fill
            className="object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-5xl bg-gradient-to-br from-green-50 to-green-100">
            {getCategoryEmoji(product.category_slug)}
          </div>
        )}

        <div className="absolute top-2 left-2 flex flex-col gap-1">
          {!isBuyRequest && product.is_organic && <span className="badge-organic text-xs"><Leaf className="w-3 h-3" /> {text.organic}</span>}
          {!isBuyRequest && product.is_seasonal && <span className="badge-seasonal text-xs"><Calendar className="w-3 h-3" /> {text.seasonal}</span>}
        </div>

        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="absolute top-2 right-2 p-2 bg-white rounded-full shadow-sm hover:bg-red-50 transition-colors disabled:opacity-60"
          title={saved ? text.removeSaved : text.save}
          aria-label={saved ? text.removeSaved : text.save}
        >
          <Heart className={`w-4 h-4 ${saved ? 'fill-red-500 text-red-500' : 'text-gray-500'}`} />
        </button>
      </div>

      <div className="p-4">
        <p className="text-xs text-primary-700 font-semibold mb-1 truncate">
          {isBuyRequest ? (product.buyer_name || text.buyer) : (product.farm_name || product.farmer_name || text.localSeller)}
        </p>
        <h3 className="font-semibold text-gray-900 leading-tight mb-2 line-clamp-2">{product.name}</h3>

        {product.farm_location && (
          <p className="flex items-center gap-1 text-xs text-gray-600 mb-3 truncate">
            <MapPin className="w-3.5 h-3.5" /> {product.farm_location}
          </p>
        )}

        <div className="flex items-end justify-between gap-2">
          <div>
            <p className="text-[11px] uppercase tracking-wide text-gray-500">{isBuyRequest ? text.targetPrice : text.price}</p>
            {isBuyRequest && product.price == null ? (
              <span className="text-sm font-bold text-gray-900">{text.openBudget}</span>
            ) : (
              <><span className="text-lg font-bold text-gray-900">₼{price.toFixed(2)}</span><span className="text-xs text-gray-600 ml-1">/ {localizedUnit(product.unit, locale)}</span></>
            )}
          </div>
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary-700">
            <MessageCircle className="w-4 h-4" /> {isBuyRequest ? `${product.response_count || 0} ${text.responses}` : text.contact}
          </span>
        </div>
      </div>
    </Link>
  );
}

function getCategoryEmoji(slug) {
  const map = {
    dairy: '🥛',
    meat: '🥩',
    honey: '🍯',
    vegetables: '🥕',
    fruits: '🍎',
    eggs: '🥚',
    grains: '🌾',
    herbs: '🌿',
    nuts: '🥜',
    organic: '✅',
  };
  return map[slug] || '🌾';
}
