'use client';

import Link from 'next/link';
import { useLocale } from 'next-intl';
import {
  ArrowRight,
  Camera,
  CheckCircle2,
  Leaf,
  MailCheck,
  MapPin,
  MessageCircle,
  Search,
  ShieldCheck,
  Sprout,
  ShoppingBasket,
  UserRound,
} from 'lucide-react';

const content = {
  en: {
    eyebrow: 'A direct farm-product advertising platform for Azerbaijan',
    title: 'Help people discover what you grow.',
    intro: 'Bağımdan gives local farmers and agricultural producers a clear place to present their products, location and contact details. Interested buyers contact the seller directly.',
    browse: 'Browse real listings',
    join: 'Create a seller profile',
    postRequest: "Post what you're looking for",
    disclosure: 'No checkout, commission or online payment. Price, availability, delivery and payment are agreed directly with the seller.',
    platformType: 'This is currently a trusted contact and advertising platform—not a checkout or payment service.',
    howEyebrow: 'Simple and transparent',
    sellersEyebrow: 'For sellers',
    howTitle: 'How Bağımdan works',
    howIntro: 'A simple path from a verified seller profile to a useful public advertisement.',
    steps: [
      { title: 'Verify your seller email', text: 'Create a seller account and confirm your email address before using seller tools.' },
      { title: 'Complete your public profile', text: 'Add your farm or seller name, region and the contact details buyers may use.' },
      { title: 'Submit a product listing', text: 'Add one advertised price, a clear description, category and an original product photo.' },
      { title: 'Speak directly with interested buyers', text: 'Visitors browse without an account and contact you by phone, WhatsApp or email.' },
    ],
    sellerTitle: 'A practical online presence for local sellers',
    sellerIntro: 'You do not need to build your own website to make your products easier to find.',
    sellerBenefits: [
      { title: 'Your own public seller profile', text: 'Keep your farm name, region, story and contact information in one professional place.' },
      { title: 'Simple product advertisements', text: 'Publish the information buyers need: photo, category, quantity, unit and one clear price.' },
      { title: 'Agricultural focus', text: 'Automated screening checks whether the image and description match an allowed farm-product category.' },
    ],
    visitorTitle: 'Useful for buyers without another account',
    visitorIntro: 'Anyone can explore public listings. Registration is only for sellers.',
    visitorPoints: [
      'Browse agricultural products by category.',
      'See the seller’s region and public profile.',
      'Contact the seller directly to confirm current details.',
      'Agree payment, collection or delivery outside the platform.',
    ],
    categoriesTitle: 'What can be advertised',
    categoriesIntro: 'The platform is limited to agricultural products and closely related farm produce.',
    categories: ['Fruit', 'Vegetables', 'Dairy', 'Eggs', 'Honey', 'Meat & poultry', 'Grains & legumes', 'Herbs', 'Seeds & seedlings', 'Farm preserves'],
    trustTitle: 'Built for clear and responsible listings',
    trustText: 'Seller email verification and product screening help reduce unrelated advertisements. Automated review supports moderation, but buyers should still confirm product details directly with the seller.',
    trustItems: ['Verified seller email', 'Product photo and text checked together', 'Uncertain listings held for manual review'],
    finalTitle: 'Give your farm products a place people can find.',
    finalText: 'Create your seller profile, add honest contact details and submit your first agricultural product advertisement.',
    finalButton: 'Become a seller',
    exploreButton: 'See current listings',
  },
  az: {
    eyebrow: 'Azərbaycan üçün birbaşa kənd təsərrüfatı məhsulları elan platforması',
    title: 'Yetişdirdiyiniz məhsulları insanlara tanıdın.',
    intro: 'Bağımdan yerli fermerlərə və kənd təsərrüfatı istehsalçılarına məhsullarını, yerləşdiyi rayonu və əlaqə məlumatlarını aydın şəkildə təqdim etmək imkanı verir. Maraqlanan alıcı satıcı ilə birbaşa əlaqə saxlayır.',
    browse: 'Real elanlara bax',
    join: 'Satıcı profili yarat',
    postRequest: 'Axtardığınızı elan edin',
    disclosure: 'Onlayn sifariş, komissiya və ödəniş yoxdur. Qiymət, mövcudluq, çatdırılma və ödəniş satıcı ilə birbaşa razılaşdırılır.',
    platformType: 'Bu, hazırda satış və ödəniş sistemi deyil — etibarlı əlaqə və elan platformasıdır.',
    howEyebrow: 'Sadə və şəffaf',
    sellersEyebrow: 'Satıcılar üçün',
    howTitle: 'Bağımdan necə işləyir',
    howIntro: 'Təsdiqlənmiş satıcı profilindən faydalı ictimai elana qədər sadə proses.',
    steps: [
      { title: 'Satıcı e-poçtunuzu təsdiqləyin', text: 'Satıcı hesabı yaradın və satıcı alətlərindən istifadə etməzdən əvvəl e-poçtunuzu təsdiqləyin.' },
      { title: 'İctimai profilinizi tamamlayın', text: 'Ferma və ya satıcı adını, rayonu və alıcıların istifadə edə biləcəyi əlaqə məlumatlarını əlavə edin.' },
      { title: 'Məhsul elanı göndərin', text: 'Bir elan qiyməti, aydın təsvir, kateqoriya və məhsulun orijinal şəklini əlavə edin.' },
      { title: 'Maraqlanan alıcılarla birbaşa danışın', text: 'Ziyarətçilər hesab yaratmadan elanlara baxır və telefon, WhatsApp və ya e-poçt vasitəsilə əlaqə saxlayır.' },
    ],
    sellerTitle: 'Yerli satıcılar üçün praktik onlayn təqdimat',
    sellerIntro: 'Məhsullarınızın tapılmasını asanlaşdırmaq üçün ayrıca sayt yaratmağa ehtiyac yoxdur.',
    sellerBenefits: [
      { title: 'İctimai satıcı profiliniz', text: 'Ferma adınızı, rayonunuzu, hekayənizi və əlaqə məlumatlarınızı peşəkar bir səhifədə saxlayın.' },
      { title: 'Sadə məhsul elanları', text: 'Alıcıya lazım olan məlumatları paylaşın: şəkil, kateqoriya, miqdar, ölçü vahidi və bir aydın qiymət.' },
      { title: 'Kənd təsərrüfatına fokus', text: 'Avtomatik yoxlama şəkil və təsvirin icazə verilən kənd təsərrüfatı kateqoriyasına uyğunluğunu yoxlayır.' },
    ],
    visitorTitle: 'Əlavə hesab olmadan alıcılar üçün faydalıdır',
    visitorIntro: 'Hər kəs ictimai elanlara baxa bilər. Qeydiyyat yalnız satıcılar üçündür.',
    visitorPoints: [
      'Kənd təsərrüfatı məhsullarına kateqoriya üzrə baxın.',
      'Satıcının rayonunu və ictimai profilini görün.',
      'Cari məlumatları dəqiqləşdirmək üçün satıcı ilə birbaşa əlaqə saxlayın.',
      'Ödəniş, məhsulun götürülməsi və ya çatdırılmanı platformadan kənar razılaşdırın.',
    ],
    categoriesTitle: 'Nələri elan etmək olar',
    categoriesIntro: 'Platforma yalnız kənd təsərrüfatı məhsulları və fermada hazırlanan uyğun məhsullar üçündür.',
    categories: ['Meyvə', 'Tərəvəz', 'Süd məhsulları', 'Yumurta', 'Bal', 'Ət və quş əti', 'Taxıl və paxlalılar', 'Göyərti və otlar', 'Toxum və tinglər', 'Ferma konservləri'],
    trustTitle: 'Aydın və məsuliyyətli elanlar üçün hazırlanıb',
    trustText: 'Satıcı e-poçtunun təsdiqi və məhsul yoxlaması aidiyyəti olmayan elanların azalmasına kömək edir. Avtomatik yoxlama moderasiyanı dəstəkləyir, lakin alıcı məhsul məlumatlarını yenə də satıcı ilə dəqiqləşdirməlidir.',
    trustItems: ['Təsdiqlənmiş satıcı e-poçtu', 'Məhsul şəkli və mətni birlikdə yoxlanılır', 'Şübhəli elanlar əl ilə yoxlama üçün saxlanılır'],
    finalTitle: 'Ferma məhsullarınızı insanların tapa biləcəyi yerdə təqdim edin.',
    finalText: 'Satıcı profilinizi yaradın, düzgün əlaqə məlumatlarını əlavə edin və ilk kənd təsərrüfatı məhsulu elanınızı göndərin.',
    finalButton: 'Satıcı ol',
    exploreButton: 'Cari elanlara bax',
  },
  ru: {
    eyebrow: 'Платформа объявлений о фермерских продуктах Азербайджана',
    title: 'Расскажите людям о том, что вы выращиваете.',
    intro: 'Bağımdan даёт местным фермерам и сельскохозяйственным производителям удобное место для представления продуктов, региона и контактных данных. Покупатели связываются с продавцом напрямую.',
    browse: 'Смотреть объявления',
    join: 'Создать профиль продавца',
    postRequest: 'Опубликовать запрос',
    disclosure: 'Нет онлайн-заказов, комиссии или оплаты. Цена, наличие, доставка и оплата согласовываются напрямую с продавцом.',
    platformType: 'Сейчас это надёжная платформа контактов и объявлений, а не сервис оплаты.',
    howEyebrow: 'Просто и прозрачно',
    sellersEyebrow: 'Продавцам',
    howTitle: 'Как работает Bağımdan',
    howIntro: 'Простой путь от подтверждённого профиля продавца до полезного публичного объявления.',
    steps: [
      { "title": "Подтвердите почту продавца", "text": "Создайте аккаунт продавца и подтвердите электронную почту перед использованием инструментов." },
      { "title": "Заполните публичный профиль", "text": "Добавьте название хозяйства, регион и контакты, которыми смогут воспользоваться покупатели." },
      { "title": "Отправьте объявление", "text": "Добавьте одну цену, понятное описание, категорию и оригинальную фотографию продукта." },
      { "title": "Общайтесь с покупателями напрямую", "text": "Посетители смотрят объявления без аккаунта и связываются по телефону, WhatsApp или электронной почте." }
    ],
    sellerTitle: 'Практичное присутствие в интернете для местных продавцов',
    sellerIntro: 'Вам не нужно создавать отдельный сайт, чтобы ваши продукты было легче найти.',
    sellerBenefits: [
      { "title": "Публичный профиль продавца", "text": "Храните название хозяйства, регион, историю и контакты на одной профессиональной странице." },
      { "title": "Простые объявления", "text": "Публикуйте нужные покупателю сведения: фотографию, категорию, количество, единицу измерения и понятную цену." },
      { "title": "Сельскохозяйственная направленность", "text": "Автоматическая проверка сопоставляет фотографию и описание с разрешённой категорией фермерских продуктов." }
    ],
    visitorTitle: 'Покупателям не нужен аккаунт',
    visitorIntro: 'Любой посетитель может просматривать публичные объявления. Регистрация предназначена только для продавцов.',
    visitorPoints: [
      'Просматривайте сельскохозяйственные продукты по категориям.',
      'Смотрите регион и публичный профиль продавца.',
      'Связывайтесь с продавцом напрямую для уточнения данных.',
      'Согласовывайте оплату, получение или доставку вне платформы.'
    ],
    categoriesTitle: 'Что можно рекламировать',
    categoriesIntro: 'Платформа предназначена только для сельскохозяйственных продуктов и связанных с ними фермерских товаров.',
    categories: ['Фрукты', 'Овощи', 'Молочные продукты', 'Яйца', 'Мёд', 'Мясо и птица', 'Зерновые и бобовые', 'Зелень', 'Семена и саженцы', 'Фермерские заготовки'],
    trustTitle: 'Для понятных и ответственных объявлений',
    trustText: 'Подтверждение почты продавца и проверка продукта помогают уменьшить количество посторонних объявлений. Автоматическая проверка помогает модерации, но покупателю всё равно следует уточнять сведения у продавца.',
    trustItems: ['Подтверждённая почта продавца', 'Фотография и текст проверяются вместе', 'Неоднозначные объявления передаются на ручную проверку'],
    finalTitle: 'Разместите фермерские продукты там, где их смогут найти.',
    finalText: 'Создайте профиль продавца, укажите достоверные контакты и отправьте первое объявление о сельскохозяйственном продукте.',
    finalButton: 'Стать продавцом',
    exploreButton: 'Посмотреть объявления',
  },
};

const stepIcons = [MailCheck, UserRound, Camera, MessageCircle];
const benefitIcons = [MapPin, Sprout, ShieldCheck];

export default function HomePage() {
  const locale = useLocale();
  const text = content[locale] || content.en;

  return (
    <div className="bg-[#f7f4ea] text-[#162b19]">
      <section className="relative overflow-hidden bg-[#162b19] text-[#f8f2e7]">
        <div className="absolute inset-0 opacity-40 bg-[radial-gradient(circle_at_80%_20%,rgba(232,160,32,0.22),transparent_30%),radial-gradient(circle_at_10%_80%,rgba(67,122,76,0.32),transparent_34%)]" />
        <div className="relative max-w-7xl mx-auto px-6 py-20 sm:py-28 lg:py-32 grid lg:grid-cols-[1.15fr_.85fr] gap-12 items-center">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-[#e8a020]/30 bg-[#e8a020]/10 px-4 py-2 text-sm font-semibold text-[#f3bf58]">
              <Leaf className="w-4 h-4" /> {text.eyebrow}
            </p>
            <h1 className="mt-6 max-w-4xl text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-[1.08]">
              {text.title}
            </h1>
            <p className="mt-6 max-w-2xl text-base sm:text-lg leading-8 text-[#d7cbb7]">
              {text.intro}
            </p>
            <div className="mt-8 flex flex-col sm:flex-row gap-3">
              <Link href={`/${locale}/buy-requests/new`} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#e8a020] px-6 py-3.5 font-bold text-[#162b19] hover:bg-[#f0b13c]">
                <ShoppingBasket className="w-5 h-5" /> {text.postRequest}
              </Link>
              <Link href={`/${locale}/products`} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#e8a020] px-6 py-3.5 font-bold text-[#162b19] hover:bg-[#f0b13c]">
                <Search className="w-5 h-5" /> {text.browse}
              </Link>
              <Link href={`/${locale}/register`} className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/25 px-6 py-3.5 font-bold text-white hover:bg-white/10">
                {text.join} <ArrowRight className="w-5 h-5" />
              </Link>
            </div>
          </div>

          <aside className="rounded-3xl border border-white/10 bg-white/[0.06] p-6 sm:p-8 backdrop-blur">
            <div className="w-12 h-12 rounded-2xl bg-[#e8a020] text-[#162b19] grid place-items-center">
              <MessageCircle className="w-6 h-6" />
            </div>
            <p className="mt-6 text-lg font-bold leading-7">{text.disclosure}</p>
            <div className="mt-6 h-px bg-white/10" />
            <p className="mt-5 flex items-start gap-3 text-sm leading-6 text-[#d7cbb7]">
              <CheckCircle2 className="w-5 h-5 mt-0.5 flex-shrink-0 text-[#e8a020]" />
              {text.platformType}
            </p>
          </aside>
        </div>
      </section>

      <section id="how-it-works" className="max-w-7xl mx-auto px-6 py-20 sm:py-24">
        <div className="max-w-3xl">
          <p className="text-sm font-bold uppercase tracking-[0.18em] text-[#9b6512]">
            {text.howEyebrow}
          </p>
          <h2 className="mt-3 text-3xl sm:text-4xl font-black">{text.howTitle}</h2>
          <p className="mt-4 text-base leading-7 text-[#536458]">{text.howIntro}</p>
        </div>
        <div className="mt-12 grid md:grid-cols-2 lg:grid-cols-4 gap-5">
          {text.steps.map((step, index) => {
            const Icon = stepIcons[index];
            return (
              <article key={step.title} className="rounded-2xl border border-[#162b19]/10 bg-white p-6 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="w-11 h-11 rounded-xl bg-[#e9f2e7] text-[#245c35] grid place-items-center">
                    <Icon className="w-5 h-5" />
                  </span>
                  <span className="text-sm font-black text-[#b77a19]">0{index + 1}</span>
                </div>
                <h3 className="mt-6 text-lg font-bold">{step.title}</h3>
                <p className="mt-3 text-sm leading-6 text-[#627067]">{step.text}</p>
              </article>
            );
          })}
        </div>
      </section>

      <section className="bg-[#e8eee4]">
        <div className="max-w-7xl mx-auto px-6 py-20 sm:py-24 grid lg:grid-cols-[.9fr_1.1fr] gap-12 items-start">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-[#9b6512]">
              {text.sellersEyebrow}
            </p>
            <h2 className="mt-3 text-3xl sm:text-4xl font-black">{text.sellerTitle}</h2>
            <p className="mt-5 text-base leading-7 text-[#536458]">{text.sellerIntro}</p>
            <Link href={`/${locale}/register`} className="mt-7 inline-flex items-center gap-2 font-bold text-[#245c35] hover:underline">
              {text.join} <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="space-y-4">
            {text.sellerBenefits.map((benefit, index) => {
              const Icon = benefitIcons[index];
              return (
                <article key={benefit.title} className="flex gap-4 rounded-2xl bg-white p-5 border border-[#162b19]/10">
                  <span className="w-11 h-11 flex-shrink-0 rounded-xl bg-[#162b19] text-[#e8a020] grid place-items-center">
                    <Icon className="w-5 h-5" />
                  </span>
                  <div>
                    <h3 className="font-bold">{benefit.title}</h3>
                    <p className="mt-1.5 text-sm leading-6 text-[#627067]">{benefit.text}</p>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-6 py-20 sm:py-24 grid lg:grid-cols-2 gap-10">
        <div className="rounded-3xl bg-[#162b19] p-7 sm:p-10 text-white">
          <Search className="w-9 h-9 text-[#e8a020]" />
          <h2 className="mt-6 text-3xl font-black">{text.visitorTitle}</h2>
          <p className="mt-4 text-[#d7cbb7] leading-7">{text.visitorIntro}</p>
          <ul className="mt-7 space-y-4">
            {text.visitorPoints.map(point => (
              <li key={point} className="flex gap-3 text-sm leading-6 text-[#f5ede0]">
                <CheckCircle2 className="w-5 h-5 mt-0.5 flex-shrink-0 text-[#e8a020]" /> {point}
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-3xl border border-[#162b19]/10 bg-white p-7 sm:p-10">
          <Sprout className="w-9 h-9 text-[#245c35]" />
          <h2 className="mt-6 text-3xl font-black">{text.categoriesTitle}</h2>
          <p className="mt-4 text-[#627067] leading-7">{text.categoriesIntro}</p>
          <div className="mt-7 flex flex-wrap gap-2.5">
            {text.categories.map(category => (
              <span key={category} className="rounded-full border border-[#245c35]/15 bg-[#edf4ea] px-4 py-2 text-sm font-semibold text-[#245c35]">
                {category}
              </span>
            ))}
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-6 pb-20 sm:pb-24">
        <div className="rounded-3xl border border-[#d9a747]/30 bg-[#fff8e9] p-7 sm:p-10 grid lg:grid-cols-[1fr_.8fr] gap-10">
          <div>
            <ShieldCheck className="w-10 h-10 text-[#9b6512]" />
            <h2 className="mt-5 text-3xl font-black">{text.trustTitle}</h2>
            <p className="mt-4 leading-7 text-[#665d4d]">{text.trustText}</p>
          </div>
          <ul className="space-y-3 self-center">
            {text.trustItems.map(item => (
              <li key={item} className="flex items-start gap-3 rounded-xl bg-white/80 p-4 text-sm font-semibold">
                <CheckCircle2 className="w-5 h-5 flex-shrink-0 text-[#245c35]" /> {item}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="bg-[#245c35] text-white">
        <div className="max-w-5xl mx-auto px-6 py-20 text-center">
          <h2 className="text-3xl sm:text-4xl font-black">{text.finalTitle}</h2>
          <p className="mt-5 mx-auto max-w-3xl leading-7 text-[#dce8da]">{text.finalText}</p>
          <div className="mt-8 flex flex-col sm:flex-row justify-center gap-3">
            <Link href={`/${locale}/register`} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#e8a020] px-6 py-3.5 font-bold text-[#162b19]">
              {text.finalButton} <ArrowRight className="w-5 h-5" />
            </Link>
            <Link href={`/${locale}/products`} className="inline-flex items-center justify-center rounded-xl border border-white/30 px-6 py-3.5 font-bold">
              {text.exploreButton}
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
