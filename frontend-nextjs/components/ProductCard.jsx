'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useLocale } from 'next-intl';
import { BadgeCheck, CalendarDays, Heart, Leaf, MapPin, PackageSearch } from 'lucide-react';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { mediaUrl, wishlist as wishlistApi } from '../lib/api';
import { dateLocale, localizedProductName, localizedUnit } from '../lib/localization';

const copy = {
  en: {
    signIn: 'Please sign in to save listings', removed: 'Listing removed from saved items', saved: 'Listing saved',
    updateError: 'Could not update saved listings', organic: 'Organic', removeSaved: 'Remove from saved listings',
    save: 'Save listing', localSeller: 'Local seller', wanted: 'BUY REQUEST', buyer: 'Buyer', openBudget: 'Open to offers',
    retail: 'Retail', wholesale: 'Wholesale', both: 'Retail + wholesale', verified: 'Verified',
    posted: 'Posted',
  },
  az: {
    signIn: 'Elanları saxlamaq üçün hesabınıza daxil olun', removed: 'Elan saxlanılanlardan silindi', saved: 'Elan saxlanıldı',
    updateError: 'Saxlanılan elanları yeniləmək mümkün olmadı', organic: 'Orqanik', removeSaved: 'Saxlanılanlardan sil',
    save: 'Elanı saxla', localSeller: 'Yerli satıcı', wanted: 'ALIŞ SORĞUSU', buyer: 'Alıcı', openBudget: 'Təkliflərə açıq',
    retail: 'Pərakəndə', wholesale: 'Topdan', both: 'Pərakəndə + topdan', verified: 'Təsdiqlənib',
    posted: 'Dərc tarixi',
  },
  ru: {
    signIn: 'Войдите, чтобы сохранять объявления', removed: 'Объявление удалено из сохранённых', saved: 'Объявление сохранено',
    updateError: 'Не удалось обновить сохранённые объявления', organic: 'Органический', removeSaved: 'Удалить из сохранённых',
    save: 'Сохранить объявление', localSeller: 'Местный продавец', wanted: 'ЗАПРОС НА ПОКУПКУ', buyer: 'Покупатель', openBudget: 'Ждет предложений',
    retail: 'Розница', wholesale: 'Опт', both: 'Розница + опт', verified: 'Проверено',
    posted: 'Опубликовано',
  },
};

const saleModeClasses = {
  RETAIL: 'bg-sky-50 text-sky-700 ring-sky-600/15',
  WHOLESALE: 'bg-amber-50 text-amber-800 ring-amber-700/15',
  BOTH: 'bg-violet-50 text-violet-700 ring-violet-600/15',
};

export default function ProductCard({ product }) {
  const locale = useLocale();
  const text = copy[locale] || copy.en;
  const { user } = useAuth();
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const isBuyRequest = product.listing_type === 'BUY';
  const saleMode = product.sale_mode || 'RETAIL';
  const productName = localizedProductName(product, locale);
  const postedDate = product.created_at
    ? new Date(product.created_at).toLocaleDateString(dateLocale(locale))
    : null;
  const price = product.price == null
    ? null
    : new Intl.NumberFormat(locale === 'az' ? 'az-AZ' : locale === 'ru' ? 'ru-RU' : 'en-US', {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
      }).format(Number(product.price));

  const handleSave = async event => {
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

  const saleModeLabel = saleMode === 'WHOLESALE'
    ? text.wholesale
    : saleMode === 'BOTH'
      ? text.both
      : text.retail;

  return (
    <Link
      href={`/${locale}/products/${product.id}`}
      className="group block min-w-0 overflow-hidden rounded-xl border border-[#d9dfd6] bg-[#fffefa] transition duration-200 hover:-translate-y-0.5 hover:border-[#aebcaf] hover:shadow-[0_10px_28px_rgba(23,63,53,0.12)]"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-[#eef0f4]">
        {isBuyRequest ? (
          <div className="flex h-full flex-col items-center justify-center bg-gradient-to-br from-[#edf3ea] to-[#dce9dc] text-[#285247]">
            <PackageSearch className="h-10 w-10" strokeWidth={1.6} />
            <span className="mt-2 rounded-md bg-[#285247] px-2 py-1 text-[10px] font-extrabold tracking-wide text-white">{text.wanted}</span>
          </div>
        ) : product.image_url ? (
          <Image
            src={mediaUrl(product.image_url)}
            alt={productName}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 20vw"
            className="object-cover transition duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full items-center justify-center bg-gradient-to-br from-[#e2ece1] to-[#d4e2d5] text-5xl">
            {getCategoryEmoji(product.category_slug)}
          </div>
        )}

        {!isBuyRequest && (
          <span className={`absolute left-2 top-2 rounded-md px-2 py-1 text-[10px] font-extrabold uppercase tracking-wide ring-1 ring-inset ${saleModeClasses[saleMode] || saleModeClasses.RETAIL}`}>
            {saleModeLabel}
          </span>
        )}

        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-full bg-white/95 shadow-sm transition hover:bg-white disabled:opacity-60"
          title={saved ? text.removeSaved : text.save}
          aria-label={saved ? text.removeSaved : text.save}
        >
          <Heart className={`h-4 w-4 ${saved ? 'fill-red-500 text-red-500' : 'text-[#5d6675]'}`} />
        </button>

        {!isBuyRequest && product.is_organic && (
          <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-md bg-white/95 px-2 py-1 text-[10px] font-bold text-emerald-700 shadow-sm">
            <Leaf className="h-3 w-3" /> {text.organic}
          </span>
        )}
      </div>

      <div className="p-3">
        <div className="mb-1 flex min-w-0 items-baseline gap-1">
          <span className="truncate text-[17px] font-extrabold text-[#25342f]">
            {price == null ? text.openBudget : `${price} ₼`}
          </span>
          {price != null && <span className="shrink-0 text-xs text-[#747d8c]">/ {localizedUnit(product.unit, locale)}</span>}
        </div>

        <h3 className="line-clamp-2 min-h-10 text-sm font-semibold leading-5 text-[#25342f]">{productName}</h3>

        <div className="mt-2 space-y-1 text-xs text-[#8d94a3]">
          <p className="flex min-w-0 items-center gap-1.5">
            {product.farm_verified && <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600" aria-label={text.verified} />}
            <span className="truncate">{isBuyRequest ? (product.buyer_name || text.buyer) : (product.farm_name || product.farmer_name || text.localSeller)}</span>
          </p>
          {product.farm_location && (
            <p className="flex min-w-0 items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{product.farm_location}</span>
            </p>
          )}
          {postedDate && (
            <p className="flex min-w-0 items-center gap-1.5">
              <CalendarDays className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{text.posted}: {postedDate}</span>
            </p>
          )}
        </div>
      </div>
    </Link>
  );
}

function getCategoryEmoji(slug) {
  const map = {
    dairy: '🥛', meat: '🥩', honey: '🍯', vegetables: '🥕', fruits: '🍎', eggs: '🥚',
    grains: '🌾', herbs: '🌿', nuts: '🥜', organic: '✅',
  };
  return map[slug] || '🌾';
}
