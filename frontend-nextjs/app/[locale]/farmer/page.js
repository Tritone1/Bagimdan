'use client';

import {
  Archive,
  CheckCircle2,
  ClipboardList,
  Eye,
  FileEdit,
  MapPin,
  Package,
  Phone,
  Plus,
  UserRound,
} from 'lucide-react';
import Link from 'next/link';
import { useLocale } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { useAuth } from '../../../context/AuthContext';
import { farmer as farmerApi } from '../../../lib/api';
import { localizedStatus, localizedUnit } from '../../../lib/localization';

const copy = {
  en: { loadError: 'Failed to load seller dashboard', workspace: 'Seller workspace', yourListings: 'Your Listings', subtitle: 'Publish advertisements and let buyers contact you directly.', create: 'Create listing', overview: 'Overview', listings: 'My listings', profile: 'Public contact profile', all: 'All listings', published: 'Published', drafts: 'Drafts', archived: 'Archived', contactReady: 'Buyers can contact you', completeProfile: 'Complete your contact profile', addPhone: 'Add a public phone number before promoting your listings.', editProfile: 'Edit contact profile', recent: 'Recent listings', recentHelp: 'Your newest product advertisements.', manage: 'Manage all', view: 'View public listing', empty: 'You have not created any listings yet.', first: 'Create your first listing' },
  az: { loadError: 'Satıcı paneli yüklənə bilmədi', workspace: 'Satıcı iş sahəsi', yourListings: 'Elanlarınız', subtitle: 'Elanlar dərc edin və alıcıların sizinlə birbaşa əlaqə saxlamasına imkan verin.', create: 'Elan yarat', overview: 'Ümumi baxış', listings: 'Elanlarım', profile: 'İctimai əlaqə profili', all: 'Bütün elanlar', published: 'Dərc edilib', drafts: 'Qaralamalar', archived: 'Arxivdə', contactReady: 'Alıcılar sizinlə əlaqə saxlaya bilər', completeProfile: 'Əlaqə profilinizi tamamlayın', addPhone: 'Elanları tanıtmadan əvvəl ictimai telefon nömrəsi əlavə edin.', editProfile: 'Əlaqə profilini redaktə et', recent: 'Son elanlar', recentHelp: 'Ən yeni məhsul elanlarınız.', manage: 'Hamısını idarə et', view: 'İctimai elana bax', empty: 'Hələ elan yaratmamısınız.', first: 'İlk elanınızı yaradın' },
  ru: { loadError: 'Не удалось загрузить панель продавца', workspace: 'Рабочее место продавца', yourListings: 'Ваши объявления', subtitle: 'Публикуйте объявления, чтобы покупатели связывались с вами напрямую.', create: 'Создать объявление', overview: 'Обзор', listings: 'Мои объявления', profile: 'Публичный контактный профиль', all: 'Все объявления', published: 'Опубликовано', drafts: 'Черновики', archived: 'В архиве', contactReady: 'Покупатели могут связаться с вами', completeProfile: 'Заполните контактный профиль', addPhone: 'Добавьте публичный номер телефона перед продвижением объявлений.', editProfile: 'Редактировать контакты', recent: 'Последние объявления', recentHelp: 'Ваши новые объявления о продуктах.', manage: 'Управлять всеми', view: 'Открыть публичное объявление', empty: 'Вы ещё не создали ни одного объявления.', first: 'Создать первое объявление' },
};

export default function SellerDashboardPage() {
  const locale = useLocale();
  const text = copy[locale] || copy.en;
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (authLoading) return;
    if (!user || !['farmer', 'admin'].includes(user.role)) {
      router.replace(`/${locale}/login`);
      return;
    }

    Promise.all([
      farmerApi.profile(),
      farmerApi.products({ limit: 6 }),
      farmerApi.products({ status: 'published', limit: 1 }),
      farmerApi.products({ status: 'draft', limit: 1 }),
      farmerApi.products({ status: 'archived', limit: 1 }),
    ]).then(([profile, recent, published, drafts, archived]) => {
      setData({
        profile: profile.data,
        recentListings: recent.data.products || [],
        total: recent.data.pagination?.total || 0,
        published: published.data.pagination?.total || 0,
        drafts: drafts.data.pagination?.total || 0,
        archived: archived.data.pagination?.total || 0,
      });
    }).catch(error => {
      toast.error(error.response?.data?.error || text.loadError);
    }).finally(() => setLoading(false));
  }, [authLoading, user, router, locale, text.loadError]);

  if (authLoading || !user || !['farmer', 'admin'].includes(user.role)) return null;

  const profileComplete = Boolean(data?.profile?.phone && data?.profile?.farm_name);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <p className="text-sm font-semibold text-primary-700">{text.workspace}</p>
          <h1 className="text-2xl font-bold text-gray-900">{data?.profile?.farm_name || text.yourListings}</h1>
          <p className="text-sm text-gray-600 mt-1">{text.subtitle}</p>
        </div>
        <Link href={`/${locale}/farmer/products/new`} className="btn-primary flex items-center gap-2">
          <Plus className="w-4 h-4" /> {text.create}
        </Link>
      </div>

      <nav className="flex gap-2 mb-8 border-b border-gray-200 pb-4 overflow-x-auto">
        <DashboardLink href={`/${locale}/farmer`} icon={ClipboardList}>{text.overview}</DashboardLink>
        <DashboardLink href={`/${locale}/farmer/products`} icon={Package}>{text.listings}</DashboardLink>
        <DashboardLink href={`/${locale}/farmer/profile`} icon={UserRound}>{text.profile}</DashboardLink>
      </nav>

      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map(item => <div key={item} className="card p-5 h-24 animate-pulse bg-gray-100" />)}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-7">
            <StatCard label={text.all} value={data?.total || 0} icon={Package} color="bg-blue-100 text-blue-700" />
            <StatCard label={text.published} value={data?.published || 0} icon={CheckCircle2} color="bg-green-100 text-green-700" />
            <StatCard label={text.drafts} value={data?.drafts || 0} icon={FileEdit} color="bg-amber-100 text-amber-700" />
            <StatCard label={text.archived} value={data?.archived || 0} icon={Archive} color="bg-gray-100 text-gray-700" />
          </div>

          <section className={`rounded-2xl border p-5 mb-7 ${profileComplete ? 'bg-green-50 border-green-200' : 'bg-amber-50 border-amber-200'}`}>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className={`font-bold ${profileComplete ? 'text-green-900' : 'text-amber-900'}`}>
                  {profileComplete ? text.contactReady : text.completeProfile}
                </h2>
                <div className={`flex flex-wrap gap-x-4 gap-y-1 text-sm mt-1 ${profileComplete ? 'text-green-800' : 'text-amber-800'}`}>
                  {data?.profile?.phone && <span className="flex items-center gap-1"><Phone className="w-3.5 h-3.5" /> {data.profile.phone}</span>}
                  {data?.profile?.farm_location && <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5" /> {data.profile.farm_location}</span>}
                  {!profileComplete && <span>{text.addPhone}</span>}
                </div>
              </div>
              <Link href={`/${locale}/farmer/profile`} className="btn-outline whitespace-nowrap">
                {text.editProfile}
              </Link>
            </div>
          </section>

          <section className="card p-5">
            <div className="flex items-center justify-between gap-4 mb-4">
              <div>
                <h2 className="font-bold text-gray-900">{text.recent}</h2>
                <p className="text-sm text-gray-600">{text.recentHelp}</p>
              </div>
              <Link href={`/${locale}/farmer/products`} className="text-sm font-semibold text-primary-700 hover:underline">
                {text.manage}
              </Link>
            </div>

            {data?.recentListings?.length ? (
              <div className="divide-y divide-gray-100">
                {data.recentListings.map(listing => (
                  <div key={listing.id} className="flex items-center gap-4 py-3">
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-gray-900 truncate">{listing.name}</p>
                      <p className="text-sm text-gray-600">
                        ₼{Number(listing.price).toFixed(2)} / {localizedUnit(listing.unit, locale)}
                      </p>
                    </div>
                    <span className={`text-xs px-2 py-1 rounded-full ${
                      listing.status === 'published'
                        ? 'bg-green-100 text-green-800'
                        : listing.status === 'draft'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-gray-100 text-gray-700'
                    }`}>
                      {localizedStatus(listing.status, locale)}
                    </span>
                    {listing.status === 'published' && (
                      <Link href={`/${locale}/products/${listing.id}`} title={text.view} className="text-gray-500 hover:text-primary-700">
                        <Eye className="w-4 h-4" />
                      </Link>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-10">
                <p className="text-gray-600 mb-4">{text.empty}</p>
                <Link href={`/${locale}/farmer/products/new`} className="btn-primary">{text.first}</Link>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}

function DashboardLink({ href, icon: Icon, children }) {
  return (
    <Link href={href} className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-100 whitespace-nowrap">
      <Icon className="w-4 h-4" /> {children}
    </Link>
  );
}

function StatCard({ label, value, icon: Icon, color }) {
  return (
    <div className="card p-5">
      <div className={`w-9 h-9 rounded-xl flex items-center justify-center mb-3 ${color}`}>
        <Icon className="w-4 h-4" />
      </div>
      <p className="text-2xl font-bold text-gray-900">{value}</p>
      <p className="text-sm text-gray-600">{label}</p>
    </div>
  );
}
