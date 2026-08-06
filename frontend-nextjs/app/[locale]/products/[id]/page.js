'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useLocale } from 'next-intl';
import { useParams } from 'next/navigation';
import {
  Award,
  Boxes,
  Calendar,
  CheckCircle2,
  ExternalLink,
  Leaf,
  Mail,
  MapPin,
  MessageCircle,
  Loader,
  PackageSearch,
  Phone,
  Send,
  ShieldCheck,
  Star,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { useAuth } from '../../../../context/AuthContext';
import { farmer as farmerApi, mediaUrl, products as productsApi, reviews as reviewsApi } from '../../../../lib/api';
import { dateLocale, localizedProductName, localizedUnit } from '../../../../lib/localization';

const phoneHref = (phone) => String(phone || '').replace(/[^\d+]/g, '');
const whatsappNumber = (phone) => String(phone || '').replace(/\D/g, '');
const saleModeCopy = {
  en: { RETAIL: 'Retail sale', WHOLESALE: 'Wholesale', BOTH: 'Retail and wholesale' },
  az: { RETAIL: 'Pərakəndə satış', WHOLESALE: 'Topdan satış', BOTH: 'Pərakəndə və topdan' },
  ru: { RETAIL: 'Розничная продажа', WHOLESALE: 'Оптовая продажа', BOTH: 'Розница и опт' },
};
const postedCopy = {
  en: 'Posted',
  az: 'Dərc tarixi',
  ru: 'Опубликовано',
};
const copy = {
  en: { notFound: 'Listing not found.', seller: 'Seller', message: 'Hello, I found your "{name}" listing on Bağımdan and would like more information.', subject: 'Bağımdan listing: {name}', back: '← Back to listings', organic: 'Organic', verified: 'Verified seller', price: 'Advertised price', priceHelp: 'Confirm price and availability directly with the seller.', seasonal: 'Seasonal', harvested: 'Harvested', local: 'Local listing', contact: 'Contact the seller', contactHelp: 'Ask about availability, collection, or delivery.', call: 'Call', email: 'Email', noContact: 'This seller has not added public contact information yet. Visit their profile for updates.', disclosure: 'Bağımdan publishes advertisements only. Payment, delivery, product inspection, and any agreement happen directly between buyer and seller.', about: 'About this listing', noDescription: 'No description provided.', sellerTitle: 'Seller', viewSeller: 'View seller profile', reviews: 'Previous customer reviews', legacyReview: 'Legacy verified purchase' },
  az: { notFound: 'Elan tapılmadı.', seller: 'Satıcı', message: 'Salam, Bağımdan saytında "{name}" elanınızı gördüm və əlavə məlumat almaq istəyirəm.', subject: 'Bağımdan elanı: {name}', back: '← Elanlara qayıt', organic: 'Orqanik', verified: 'Təsdiqlənmiş satıcı', price: 'Elan qiyməti', priceHelp: 'Qiymət və mövcudluğu birbaşa satıcı ilə dəqiqləşdirin.', seasonal: 'Mövsümi', harvested: 'Yığım tarixi', local: 'Yerli elan', contact: 'Satıcı ilə əlaqə', contactHelp: 'Mövcudluq, götürülmə və ya çatdırılma barədə soruşun.', call: 'Zəng et', email: 'E-poçt', noContact: 'Bu satıcı hələ ictimai əlaqə məlumatı əlavə etməyib. Yeniliklər üçün profilinə baxın.', disclosure: 'Bağımdan yalnız elanları dərc edir. Ödəniş, çatdırılma, məhsulun yoxlanması və razılaşmalar birbaşa alıcı ilə satıcı arasında aparılır.', about: 'Elan haqqında', noDescription: 'Təsvir verilməyib.', sellerTitle: 'Satıcı', viewSeller: 'Satıcı profilinə bax', reviews: 'Əvvəlki alıcı rəyləri', legacyReview: 'Əvvəlki təsdiqlənmiş alış' },
  ru: { notFound: 'Объявление не найдено.', seller: 'Продавец', message: 'Здравствуйте! Я нашёл объявление «{name}» на Bağımdan и хотел бы узнать подробности.', subject: 'Объявление Bağımdan: {name}', back: '← Назад к объявлениям', organic: 'Органический', verified: 'Проверенный продавец', price: 'Цена в объявлении', priceHelp: 'Уточните цену и наличие непосредственно у продавца.', seasonal: 'Сезонный', harvested: 'Собрано', local: 'Местное объявление', contact: 'Связаться с продавцом', contactHelp: 'Уточните наличие, получение или доставку.', call: 'Позвонить', email: 'Почта', noContact: 'Продавец пока не добавил публичные контакты. Следите за обновлениями профиля.', disclosure: 'Bağımdan только публикует объявления. Оплата, доставка, проверка продукта и любые соглашения происходят напрямую между покупателем и продавцом.', about: 'Об объявлении', noDescription: 'Описание не предоставлено.', sellerTitle: 'Продавец', viewSeller: 'Открыть профиль продавца', reviews: 'Предыдущие отзывы покупателей', legacyReview: 'Ранее подтверждённая покупка' },
};

export default function ProductDetailPage() {
  const locale = useLocale();
  const text = copy[locale] || copy.en;
  const { id } = useParams();
  const [product, setProduct] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [selectedImage, setSelectedImage] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.allSettled([
      productsApi.get(id),
      reviewsApi.list(id, { limit: 10 }),
    ]).then(([productResult, reviewResult]) => {
      if (productResult.status === 'fulfilled') setProduct(productResult.value.data);
      if (reviewResult.status === 'fulfilled') setReviews(reviewResult.value.data?.reviews || []);
    }).finally(() => setLoading(false));
  }, [id]);

  const images = useMemo(() => {
    if (!product) return [];
    const productImages = product.images?.filter(image => image.image_url) || [];
    if (productImages.length) return productImages;
    return product.image_url ? [{ image_url: product.image_url }] : [];
  }, [product]);

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-8 animate-pulse">
        <div className="grid md:grid-cols-2 gap-8">
          <div className="aspect-square bg-gray-200 rounded-2xl" />
          <div className="space-y-4">
            <div className="h-7 bg-gray-200 rounded w-3/4" />
            <div className="h-10 bg-gray-200 rounded w-1/2" />
            <div className="h-48 bg-gray-200 rounded" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return <div className="text-center py-20 text-gray-600">{text.notFound}</div>;
  }

  if (product.listing_type === 'BUY') {
    return <BuyRequestDetail product={product} locale={locale} />;
  }

  const price = Number(product.price || 0);
  const productName = localizedProductName(product, locale);
  const rating = Number(product.avg_rating || 0);
  const phone = product.contact_phone;
  const email = product.contact_email;
  const sellerName = product.farm_name || product.farmer_name || text.seller;
  const saleModeLabel = (saleModeCopy[locale] || saleModeCopy.en)[product.sale_mode || 'RETAIL'];
  const message = text.message.replace('{name}', productName);
  const mailLink = email
    ? `mailto:${email}?subject=${encodeURIComponent(text.subject.replace('{name}', productName))}&body=${encodeURIComponent(message)}`
    : null;
  const whatsappLink = whatsappNumber(phone)
    ? `https://wa.me/${whatsappNumber(phone)}?text=${encodeURIComponent(message)}`
    : null;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-5">
        <Link href={`/${locale}/products`} className="text-sm text-primary-700 hover:underline">
          {text.back}
        </Link>
      </div>

      <div className="grid md:grid-cols-2 gap-10 mb-10">
        <section>
          <div className="relative aspect-square rounded-2xl overflow-hidden bg-gray-100 mb-3">
            {images[selectedImage]?.image_url ? (
              <Image
                src={mediaUrl(images[selectedImage].image_url)}
                alt={productName}
                fill
                className="object-cover"
                priority
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-8xl">🌾</div>
            )}
            {product.is_organic && (
              <span className="absolute top-3 left-3 badge-organic">
                <Leaf className="w-3 h-3" /> {text.organic}
              </span>
            )}
          </div>

          {images.length > 1 && (
            <div className="flex gap-2">
              {images.map((image, index) => (
                <button
                  key={image.id || image.image_url}
                  type="button"
                  onClick={() => setSelectedImage(index)}
                  className={`w-16 h-16 rounded-xl overflow-hidden border-2 ${
                    selectedImage === index ? 'border-primary-600' : 'border-transparent'
                  }`}
                >
                  <Image src={mediaUrl(image.image_url)} alt="" width={64} height={64} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </section>

        <section>
          <Link href={`/${locale}/farms/${product.farmer_user_id}`} className="text-primary-700 text-sm font-semibold hover:underline">
            {sellerName}
            {product.is_verified && <span className="ml-2 badge-verified text-xs">✓ {text.verified}</span>}
          </Link>

          <h1 className="text-3xl font-bold text-gray-900 mt-2 mb-3">{productName}</h1>

          {product.created_at && (
            <p className="mb-3 flex items-center gap-1.5 text-sm text-gray-600">
              <Calendar className="h-4 w-4 text-primary-700" />
              {postedCopy[locale] || postedCopy.en}: {new Date(product.created_at).toLocaleDateString(dateLocale(locale))}
            </p>
          )}

          {product.farm_location && (
            <p className="flex items-center gap-1.5 text-sm text-gray-700 mb-4">
              <MapPin className="w-4 h-4 text-primary-700" /> {product.farm_location}
            </p>
          )}

          <div className="mb-5">
            <p className="text-xs uppercase tracking-wide text-gray-500 mb-1">{text.price}</p>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-bold text-gray-900">₼{price.toFixed(2)}</span>
              <span className="text-gray-600">/ {localizedUnit(product.unit, locale)}</span>
            </div>
            <p className="text-xs text-gray-500 mt-1">{text.priceHelp}</p>
          </div>

          <div className="flex flex-wrap gap-2 mb-6">
            <span className="inline-flex items-center gap-1 rounded-full bg-orange-50 px-2.5 py-1 text-xs font-bold text-orange-700">
              <Boxes className="h-3.5 w-3.5" /> {saleModeLabel}
            </span>
            {product.is_organic && <span className="badge-organic"><Leaf className="w-3 h-3" /> {text.organic}</span>}
            {product.is_seasonal && <span className="badge-seasonal"><Calendar className="w-3 h-3" /> {text.seasonal}</span>}
            {product.harvest_date && (
              <span className="bg-green-50 text-green-800 text-xs px-2 py-1 rounded-full">
                {text.harvested} {new Date(product.harvest_date).toLocaleDateString(dateLocale(locale))}
              </span>
            )}
            {product.farm_location && (
              <span className="bg-gray-100 text-gray-700 text-xs px-2 py-1 rounded-full">
                <Award className="w-3 h-3 inline mr-1" />{text.local}
              </span>
            )}
          </div>

          <div className="card p-5 border-2 border-primary-100">
            <div className="flex items-start justify-between gap-4 mb-4">
              <div>
                <h2 className="font-bold text-gray-900 text-lg">{text.contact}</h2>
                <p className="text-sm text-gray-600">{text.contactHelp}</p>
              </div>
              <MessageCircle className="w-6 h-6 text-primary-700" />
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              {phone && (
                <a href={`tel:${phoneHref(phone)}`} className="btn-primary justify-center gap-2">
                  <Phone className="w-4 h-4" /> {text.call} {phone}
                </a>
              )}
              {whatsappLink && (
                <a href={whatsappLink} target="_blank" rel="noopener noreferrer" className="btn-outline justify-center gap-2">
                  <MessageCircle className="w-4 h-4" /> WhatsApp
                </a>
              )}
              {mailLink && (
                <a href={mailLink} className="btn-outline justify-center gap-2 sm:col-span-2">
                  <Mail className="w-4 h-4" /> {text.email} {email}
                </a>
              )}
            </div>

            {!phone && !email && (
              <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
                {text.noContact}
              </p>
            )}
          </div>

          <div className="mt-4 flex items-start gap-2 rounded-xl bg-blue-50 p-4 text-sm text-blue-900">
            <ShieldCheck className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <p>
              {text.disclosure}
            </p>
          </div>
        </section>
      </div>

      <section className="grid md:grid-cols-[2fr_1fr] gap-6">
        <div className="card p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-3">{text.about}</h2>
          <p className="text-gray-700 whitespace-pre-line">{product.description || text.noDescription}</p>
        </div>

        <div className="card p-6">
          <h2 className="font-bold text-gray-900 mb-3">{text.sellerTitle}</h2>
          <p className="font-semibold text-gray-900">{sellerName}</p>
          {product.farmer_name && product.farm_name && <p className="text-sm text-gray-600">{product.farmer_name}</p>}
          {product.farm_description && <p className="text-sm text-gray-700 mt-3">{product.farm_description}</p>}
          <Link href={`/${locale}/farms/${product.farmer_user_id}`} className="inline-flex items-center gap-1 text-sm font-semibold text-primary-700 mt-4 hover:underline">
            {text.viewSeller} <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        </div>
      </section>

      {reviews.length > 0 && (
        <section className="mt-8">
          <div className="flex items-center gap-2 mb-4">
            <h2 className="text-xl font-bold text-gray-900">{text.reviews}</h2>
            {rating > 0 && (
              <span className="flex items-center gap-1 text-sm text-gray-700">
                <Star className="w-4 h-4 fill-amber-400 text-amber-400" /> {rating.toFixed(1)}
              </span>
            )}
          </div>
          <div className="grid md:grid-cols-2 gap-4">
            {reviews.map(review => (
              <article key={review.id} className="card p-4">
                <div className="flex items-center justify-between gap-3 mb-2">
                  <p className="font-semibold text-sm text-gray-900">{review.reviewer_name}</p>
                  {review.is_verified_purchase && (
                    <span className="flex items-center gap-1 text-xs text-green-700">
                      <CheckCircle2 className="w-3.5 h-3.5" /> {text.legacyReview}
                    </span>
                  )}
                </div>
                <div className="flex mb-2">
                  {[1, 2, 3, 4, 5].map(star => (
                    <Star key={star} className={`w-3.5 h-3.5 ${star <= review.rating ? 'fill-amber-400 text-amber-400' : 'text-gray-300'}`} />
                  ))}
                </div>
                {review.title && <p className="font-medium text-gray-900">{review.title}</p>}
                {review.review && <p className="text-sm text-gray-700 mt-1">{review.review}</p>}
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

const buyCopy = {
  en: {
    back: '← Back to listings', badge: 'BUY REQUEST', postedBy: 'Posted by', need: 'What the buyer needs',
    target: 'Target price', offers: 'Open to seller offers', quantity: 'Requested quantity', deadline: 'Needed by',
    responses: 'Seller responses', responseCount: 'responses received', empty: 'No seller has responded yet.',
    respond: 'Send an offer', respondHelp: 'The buyer will see your quote and public seller contact details.',
    quote: 'Your price (optional)', message: 'Message to buyer', messagePlaceholder: 'Explain what you can supply, quality, availability, and delivery terms.',
    match: 'Match one of your listings (optional)', noMatch: 'No linked listing', send: 'Send offer', sending: 'Sending...', sent: 'Your offer was sent.', error: 'Could not send your offer.',
    sellerOnly: 'Sign in with a verified seller account to respond.', signIn: 'Seller sign in',
    privateNote: 'Only the buyer who posted this request can see seller contact details and full responses.',
    verified: 'Verified seller', linked: 'Matched listing', call: 'Call', email: 'Email', flexible: 'Price not specified',
  },
  az: {
    back: '← Elanlara qayıt', badge: 'ALIŞ SORĞUSU', postedBy: 'Elanı yerləşdirdi', need: 'Alıcıya nə lazımdır',
    target: 'Hədəf qiymət', offers: 'Satıcı təkliflərinə açıq', quantity: 'Tələb olunan miqdar', deadline: 'Lazım olan tarix',
    responses: 'Satıcı cavabları', responseCount: 'cavab alınıb', empty: 'Hələ heç bir satıcı cavab verməyib.',
    respond: 'Təklif göndər', respondHelp: 'Alıcı qiymətinizi və ictimai satıcı əlaqə məlumatlarınızı görəcək.',
    quote: 'Qiymətiniz (istəyə bağlı)', message: 'Alıcıya mesaj', messagePlaceholder: 'Təklif etdiyiniz məhsulu, keyfiyyəti, mövcudluğu və çatdırılma şərtlərini yazın.',
    match: 'Elanlarınızdan birini uyğunlaşdırın (istəyə bağlı)', noMatch: 'Elan əlaqələndirilməyib', send: 'Təklif göndər', sending: 'Göndərilir...', sent: 'Təklifiniz göndərildi.', error: 'Təklif göndərilə bilmədi.',
    sellerOnly: 'Cavab vermək üçün təsdiqlənmiş satıcı hesabı ilə daxil olun.', signIn: 'Satıcı girişi',
    privateNote: 'Satıcı əlaqə məlumatlarını və tam cavabları yalnız sorğunu yerləşdirən alıcı görə bilər.',
    verified: 'Təsdiqlənmiş satıcı', linked: 'Uyğun elan', call: 'Zəng et', email: 'E-poçt', flexible: 'Qiymət göstərilməyib',
  },
  ru: {
    back: '← Назад к объявлениям', badge: 'ЗАПРОС НА ПОКУПКУ', postedBy: 'Опубликовал', need: 'Что нужно покупателю',
    target: 'Желаемая цена', offers: 'Открыт к предложениям', quantity: 'Нужное количество', deadline: 'Нужно до',
    responses: 'Ответы продавцов', responseCount: 'ответов', empty: 'Продавцы пока не ответили.',
    respond: 'Отправить предложение', respondHelp: 'Покупатель увидит вашу цену и публичные контакты.',
    quote: 'Ваша цена (необязательно)', message: 'Сообщение покупателю', messagePlaceholder: 'Опишите товар, качество, наличие и условия доставки.',
    match: 'Связать с вашим объявлением (необязательно)', noMatch: 'Без связанного объявления', send: 'Отправить', sending: 'Отправка...', sent: 'Ваше предложение отправлено.', error: 'Не удалось отправить предложение.',
    sellerOnly: 'Войдите в подтверждённый аккаунт продавца, чтобы ответить.', signIn: 'Вход для продавца',
    privateNote: 'Только автор запроса видит контакты и полные ответы.',
    verified: 'Проверенный продавец', linked: 'Связанное объявление', call: 'Позвонить', email: 'Почта', flexible: 'Цена не указана',
  },
};

function BuyRequestDetail({ product, locale }) {
  const text = buyCopy[locale] || buyCopy.en;
  const { user } = useAuth();
  const [sellerProducts, setSellerProducts] = useState([]);
  const [form, setForm] = useState({ quote_price: '', message: '', product_id: '' });
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (user?.role === 'farmer') {
      farmerApi.products({ status: 'published', limit: 50 })
        .then(({ data }) => setSellerProducts(data.products || []))
        .catch(() => setSellerProducts([]));
    }
  }, [user?.role]);

  const submit = async (event) => {
    event.preventDefault();
    setSending(true);
    try {
      await productsApi.respondToBuyRequest(product.id, form);
      toast.success(text.sent);
      setForm(current => ({ ...current, message: '' }));
    } catch (error) {
      toast.error(error.response?.data?.error || text.error);
    } finally {
      setSending(false);
    }
  };

  const isOwner = user?.id === product.buyer_id;
  const productName = localizedProductName(product, locale);
  const targetPrice = product.price == null ? text.flexible : `₼${Number(product.price).toFixed(2)} / ${localizedUnit(product.unit, locale)}`;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <Link href={`/${locale}/products?type=buy`} className="text-sm font-semibold text-primary-700 hover:underline">{text.back}</Link>

      <div className="mt-5 grid gap-6 lg:grid-cols-[1.35fr_.65fr]">
        <main className="space-y-6">
          <section className="card p-6 sm:p-8">
            <span className="inline-flex items-center gap-2 rounded-full bg-amber-100 px-3 py-1 text-xs font-black tracking-wide text-amber-900">
              <PackageSearch className="h-4 w-4" /> {text.badge}
            </span>
            <h1 className="mt-5 text-3xl font-black text-gray-900">{productName}</h1>
            <p className="mt-2 text-sm text-gray-500">{text.postedBy} <span className="font-semibold text-gray-700">{product.buyer_name}</span></p>
            <div className="mt-6 border-t border-gray-100 pt-6">
              <h2 className="text-lg font-bold">{text.need}</h2>
              <p className="mt-3 whitespace-pre-line leading-7 text-gray-700">{product.description}</p>
            </div>
          </section>

          {isOwner && (
            <section className="card p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-xl font-bold">{text.responses}</h2>
                <span className="rounded-full bg-primary-50 px-3 py-1 text-sm font-bold text-primary-800">{product.response_count || 0} {text.responseCount}</span>
              </div>
              <div className="mt-5 space-y-4">
                {!product.responses?.length ? <p className="rounded-xl bg-gray-50 p-4 text-sm text-gray-600">{text.empty}</p> : product.responses.map(response => (
                  <article key={response.id} className="rounded-2xl border border-gray-200 p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="font-bold text-gray-900">{response.farm_name || response.seller_name}</p>
                        {response.seller_verified && <span className="mt-1 inline-flex rounded-full bg-blue-50 px-2 py-0.5 text-xs font-bold text-blue-700">{text.verified}</span>}
                      </div>
                      {response.quote_price && <p className="text-xl font-black text-primary-800">₼{Number(response.quote_price).toFixed(2)}</p>}
                    </div>
                    <p className="mt-4 whitespace-pre-line text-sm leading-6 text-gray-700">{response.message}</p>
                    {response.matched_product_name && <p className="mt-3 text-sm font-semibold text-primary-700">{text.linked}: {response.matched_product_name}</p>}
                    <div className="mt-4 flex flex-wrap gap-2">
                      {response.seller_phone && <a href={`tel:${phoneHref(response.seller_phone)}`} className="btn-primary min-h-11 gap-2 px-4"><Phone className="h-4 w-4" /> {text.call}</a>}
                      {response.seller_email && <a href={`mailto:${response.seller_email}`} className="btn-outline min-h-11 gap-2 px-4"><Mail className="h-4 w-4" /> {text.email}</a>}
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}
        </main>

        <aside className="space-y-5">
          <section className="card p-5">
            <dl className="space-y-4">
              <div><dt className="text-xs font-bold uppercase tracking-wide text-gray-500">{text.target}</dt><dd className="mt-1 font-black text-gray-900">{targetPrice}</dd></div>
              {product.stock_quantity > 0 && <div><dt className="text-xs font-bold uppercase tracking-wide text-gray-500">{text.quantity}</dt><dd className="mt-1 font-bold">{product.stock_quantity} {localizedUnit(product.unit, locale)}</dd></div>}
              {product.available_until && <div><dt className="text-xs font-bold uppercase tracking-wide text-gray-500">{text.deadline}</dt><dd className="mt-1 font-bold">{new Date(product.available_until).toLocaleDateString(dateLocale(locale))}</dd></div>}
            </dl>
          </section>

          {!isOwner && user?.role === 'farmer' && (
            <form onSubmit={submit} className="card space-y-4 p-5">
              <div><h2 className="font-bold text-gray-900">{text.respond}</h2><p className="mt-1 text-sm text-gray-600">{text.respondHelp}</p></div>
              <label className="block text-sm font-medium">{text.quote}<input type="number" min="0.01" step="0.01" value={form.quote_price} onChange={event => setForm(current => ({ ...current, quote_price: event.target.value }))} className="input mt-1 min-h-11" /></label>
              <label className="block text-sm font-medium">{text.match}<select value={form.product_id} onChange={event => setForm(current => ({ ...current, product_id: event.target.value }))} className="input mt-1 min-h-11"><option value="">{text.noMatch}</option>{sellerProducts.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
              <label className="block text-sm font-medium">{text.message} *<textarea required minLength={10} rows={5} value={form.message} onChange={event => setForm(current => ({ ...current, message: event.target.value }))} className="input mt-1 resize-none" placeholder={text.messagePlaceholder} /></label>
              <button disabled={sending} className="btn-primary min-h-11 w-full gap-2">{sending ? <Loader className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}{sending ? text.sending : text.send}</button>
            </form>
          )}

          {!isOwner && !user && (
            <section className="card p-5"><p className="text-sm leading-6 text-gray-700">{text.sellerOnly}</p><Link href={`/${locale}/login?redirect=${encodeURIComponent(`/${locale}/products/${product.id}`)}`} className="btn-primary mt-4 min-h-11 w-full">{text.signIn}</Link></section>
          )}

          <p className="flex items-start gap-2 rounded-xl bg-blue-50 p-4 text-sm leading-6 text-blue-900"><ShieldCheck className="mt-0.5 h-5 w-5 flex-shrink-0" /> {text.privateNote}</p>
        </aside>
      </div>
    </div>
  );
}
