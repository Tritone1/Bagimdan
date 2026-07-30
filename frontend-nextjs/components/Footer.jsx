'use client';

import { Leaf, MapPin, ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import { useLocale } from 'next-intl';

export default function Footer() {
  const locale = useLocale();
  const year = new Date().getFullYear();
  const translations = {
    az: {
    description: 'Azərbaycan fermerlərini və yerli istehsalçıları maraqlanan alıcılarla birbaşa əlaqələndirən elan platforması.',
    location: 'Bakı, Azərbaycan',
    explore: 'Kəşf et',
    listings: 'Məhsul elanları',
    directory: 'Satıcı kataloqu',
    how: 'Necə işləyir',
    forSellers: 'Satıcılar üçün',
    create: 'Satıcı hesabı yarat',
    publish: 'Elan yerləşdir',
    profile: 'Əlaqə profili',
    rights: 'Bütün hüquqlar qorunur.',
      disclosure: 'Bağımdan yalnız elanları yerləşdirir və istifadəçilər arasındakı ödəniş, çatdırılma və razılaşmaların tərəfi deyil.',
    },
    ru: {
      description: 'Платформа объявлений, которая напрямую связывает фермеров и местных производителей Азербайджана с покупателями.',
      location: 'Баку, Азербайджан',
      explore: 'Разделы',
      listings: 'Объявления о продуктах',
      directory: 'Каталог продавцов',
      how: 'Как это работает',
      forSellers: 'Продавцам',
      create: 'Создать аккаунт продавца',
      publish: 'Разместить объявление',
      profile: 'Контактный профиль',
      rights: 'Все права защищены.',
      disclosure: 'Bağımdan только размещает объявления и не является стороной платежей, доставки или соглашений между пользователями.',
    },
    en: {
    description: 'A listings platform connecting Azerbaijani growers and local producers directly with interested buyers.',
    location: 'Baku, Azerbaijan',
    explore: 'Explore',
    listings: 'Product listings',
    directory: 'Seller directory',
    how: 'How it works',
    forSellers: 'For sellers',
    create: 'Create seller account',
    publish: 'Publish a listing',
    profile: 'Contact profile',
    rights: 'All rights reserved.',
      disclosure: 'Bağımdan hosts advertisements only and is not a party to payments, delivery, or agreements between users.',
    },
  };
  const text = translations[locale] || translations.en;

  return (
    <footer className="mt-16 bg-[#162b19] text-[#d7cbb7]">
      <div className="max-w-7xl mx-auto px-6 py-12">
        <div className="grid md:grid-cols-[2fr_1fr_1fr] gap-10">
          <div>
            <div className="flex items-center gap-2 mb-4">
              <span className="w-8 h-8 rounded-lg bg-[#e8a020] text-[#162b19] grid place-items-center">
                <Leaf className="w-5 h-5" />
              </span>
              <span className="text-[#f5ede0] text-lg font-bold">Bağımdan</span>
            </div>
            <p className="text-sm leading-6 max-w-md">
              {text.description}
            </p>
            <p className="flex items-center gap-1.5 text-sm mt-3">
              <MapPin className="w-4 h-4 text-[#e8a020]" /> {text.location}
            </p>
          </div>

          <div>
            <h2 className="font-bold text-[#f5ede0] mb-4">{text.explore}</h2>
            <div className="flex flex-col gap-2 text-sm">
              <Link href={`/${locale}/products`} className="hover:text-[#e8a020]">{text.listings}</Link>
              <Link href={`/${locale}/farms`} className="hover:text-[#e8a020]">{text.directory}</Link>
              <Link href={`/${locale}/#how-it-works`} className="hover:text-[#e8a020]">{text.how}</Link>
            </div>
          </div>

          <div>
            <h2 className="font-bold text-[#f5ede0] mb-4">{text.forSellers}</h2>
            <div className="flex flex-col gap-2 text-sm">
              <Link href={`/${locale}/register`} className="hover:text-[#e8a020]">{text.create}</Link>
              <Link href={`/${locale}/farmer/products/new`} className="hover:text-[#e8a020]">{text.publish}</Link>
              <Link href={`/${locale}/farmer/profile`} className="hover:text-[#e8a020]">{text.profile}</Link>
            </div>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-white/10 flex flex-col md:flex-row gap-4 md:items-center justify-between text-xs">
          <p>© {year} Bağımdan. {text.rights}</p>
          <p className="flex items-start gap-2 max-w-2xl text-[#c4b89f]">
            <ShieldCheck className="w-4 h-4 flex-shrink-0" />
            {text.disclosure}
          </p>
        </div>
      </div>
    </footer>
  );
}
