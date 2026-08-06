'use client';

import { Leaf, MapPin, ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import { useLocale } from 'next-intl';

const copy = {
  en: {
    description: 'A listings platform connecting Azerbaijani growers and local producers directly with interested buyers.',
    location: 'Baku, Azerbaijan', explore: 'Explore', listings: 'Product listings', directory: 'Seller directory',
    how: 'How it works', forSellers: 'For sellers', create: 'Create seller account', publish: 'Publish a listing',
    profile: 'Contact profile', rights: 'All rights reserved.',
    disclosure: 'Bağımdan hosts advertisements only and is not a party to payments, delivery, or agreements between users.',
  },
  az: {
    description: 'Azərbaycan fermerlərini və yerli istehsalçıları maraqlanan alıcılarla birbaşa əlaqələndirən elan platforması.',
    location: 'Bakı, Azərbaycan', explore: 'Kəşf et', listings: 'Məhsul elanları', directory: 'Satıcı kataloqu',
    how: 'Necə işləyir', forSellers: 'Satıcılar üçün', create: 'Satıcı hesabı yarat', publish: 'Elan yerləşdir',
    profile: 'Əlaqə profili', rights: 'Bütün hüquqlar qorunur.',
    disclosure: 'Bağımdan yalnız elanları yerləşdirir və istifadəçilər arasındakı ödəniş, çatdırılma və razılaşmaların tərəfi deyil.',
  },
  ru: {
    description: 'Платформа объявлений, которая напрямую связывает фермеров и местных производителей Азербайджана с покупателями.',
    location: 'Баку, Азербайджан', explore: 'Разделы', listings: 'Объявления о продуктах', directory: 'Каталог продавцов',
    how: 'Как это работает', forSellers: 'Продавцам', create: 'Создать аккаунт продавца', publish: 'Разместить объявление',
    profile: 'Контактный профиль', rights: 'Все права защищены.',
    disclosure: 'Bağımdan только размещает объявления и не является стороной платежей, доставки или соглашений между пользователями.',
  },
};

export default function Footer() {
  const locale = useLocale();
  const text = copy[locale] || copy.en;
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-[#31594f] bg-[#173f35] text-[#cddbd4]">
      <div className="mx-auto max-w-[1280px] px-6 py-10">
        <div className="grid gap-8 md:grid-cols-[2fr_1fr_1fr]">
          <div>
            <div className="mb-3 flex items-center gap-2">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#e6b857] text-[#173f35]"><Leaf className="h-4 w-4" /></span>
              <span className="text-lg font-black tracking-[-0.03em] text-[#fffaf0]">Bağımdan<span className="text-[#e6b857]">.</span></span>
            </div>
            <p className="max-w-md text-sm leading-6">{text.description}</p>
            <p className="mt-3 flex items-center gap-1.5 text-sm"><MapPin className="h-4 w-4 text-[#e6b857]" /> {text.location}</p>
          </div>
          <FooterLinks title={text.explore} links={[
            [`/${locale}/products`, text.listings], [`/${locale}/farms`, text.directory], [`/${locale}/#how-it-works`, text.how],
          ]} />
          <FooterLinks title={text.forSellers} links={[
            [`/${locale}/register`, text.create], [`/${locale}/farmer/products/new`, text.publish], [`/${locale}/farmer/profile`, text.profile],
          ]} />
        </div>
        <div className="mt-8 flex flex-col gap-3 border-t border-white/10 pt-5 text-xs md:flex-row md:items-center md:justify-between">
          <p>© {year} Bağımdan. {text.rights}</p>
          <p className="flex max-w-2xl items-start gap-2"><ShieldCheck className="h-4 w-4 shrink-0 text-[#e6b857]" /> {text.disclosure}</p>
        </div>
      </div>
    </footer>
  );
}

function FooterLinks({ title, links }) {
  return (
    <div>
      <h2 className="mb-3 font-extrabold text-[#fffaf0]">{title}</h2>
      <div className="flex flex-col gap-2 text-sm">
        {links.map(([href, label]) => <Link key={href} href={href} className="hover:text-[#e6b857]">{label}</Link>)}
      </div>
    </div>
  );
}
