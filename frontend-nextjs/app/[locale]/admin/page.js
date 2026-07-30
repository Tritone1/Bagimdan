'use client';

import { CheckCircle2, LayoutDashboard, Package, Users } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useLocale } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { useAuth } from '../../../context/AuthContext';
import { admin as adminApi, mediaUrl } from '../../../lib/api';

const copy = {
  en: { loadError: 'Failed to load administration dashboard', verified: 'Seller verified', verifyError: 'Failed to verify seller', defaultApproval: 'Manually confirmed as a valid agricultural product.', approvalNote: 'Approval note', rejectionNote: 'Explain why this listing is rejected', published: 'Listing published', rejected: 'Listing rejected', moderateError: 'Failed to moderate listing', eyebrow: 'Listings administration', title: 'Admin Dashboard', dashboard: 'Dashboard', users: 'Users', sellers: 'Sellers', publicListings: 'Public Listings', buyers: 'Buyers', verifiedSellers: 'Verified Sellers', activeListings: 'Active Listings', pendingSellers: 'Pending seller verification', pendingSellersHelp: 'Review sellers before their public profile is promoted.', viewAll: 'View all', noLocation: 'Location not provided', verifySeller: 'Verify seller', noSellers: 'No sellers are waiting for verification.', pendingListings: 'Listings waiting for manual review', pendingListingsHelp: 'Review advertisements when the automated agricultural product check is uncertain or unavailable.', noExplanation: 'No automated review explanation is available.', approve: 'Approve', reject: 'Reject', noListings: 'No listings are waiting for manual review.' },
  az: { loadError: 'Admin paneli yüklənə bilmədi', verified: 'Satıcı təsdiqləndi', verifyError: 'Satıcını təsdiqləmək mümkün olmadı', defaultApproval: 'Etibarlı kənd təsərrüfatı məhsulu olduğu əl ilə təsdiqləndi.', approvalNote: 'Təsdiq qeydi', rejectionNote: 'Elanın niyə rədd edildiyini izah edin', published: 'Elan dərc edildi', rejected: 'Elan rədd edildi', moderateError: 'Elanı moderasiya etmək mümkün olmadı', eyebrow: 'Elanların idarə edilməsi', title: 'Admin paneli', dashboard: 'İdarə paneli', users: 'İstifadəçilər', sellers: 'Satıcılar', publicListings: 'İctimai elanlar', buyers: 'Alıcılar', verifiedSellers: 'Təsdiqlənmiş satıcılar', activeListings: 'Aktiv elanlar', pendingSellers: 'Satıcı təsdiqi gözləyir', pendingSellersHelp: 'İctimai profil irəli çəkilməzdən əvvəl satıcıları yoxlayın.', viewAll: 'Hamısına bax', noLocation: 'Yer göstərilməyib', verifySeller: 'Satıcını təsdiqlə', noSellers: 'Təsdiq gözləyən satıcı yoxdur.', pendingListings: 'Əl ilə yoxlama gözləyən elanlar', pendingListingsHelp: 'Avtomatik yoxlama qeyri-müəyyən və ya əlçatmaz olduqda elanları nəzərdən keçirin.', noExplanation: 'Avtomatik yoxlama izahı yoxdur.', approve: 'Təsdiqlə', reject: 'Rədd et', noListings: 'Əl ilə yoxlama gözləyən elan yoxdur.' },
  ru: { loadError: 'Не удалось загрузить панель администратора', verified: 'Продавец подтверждён', verifyError: 'Не удалось подтвердить продавца', defaultApproval: 'Вручную подтверждено как сельскохозяйственный продукт.', approvalNote: 'Комментарий к одобрению', rejectionNote: 'Объясните причину отклонения объявления', published: 'Объявление опубликовано', rejected: 'Объявление отклонено', moderateError: 'Не удалось проверить объявление', eyebrow: 'Управление объявлениями', title: 'Панель администратора', dashboard: 'Панель', users: 'Пользователи', sellers: 'Продавцы', publicListings: 'Публичные объявления', buyers: 'Покупатели', verifiedSellers: 'Проверенные продавцы', activeListings: 'Активные объявления', pendingSellers: 'Продавцы, ожидающие проверки', pendingSellersHelp: 'Проверьте продавцов перед продвижением публичного профиля.', viewAll: 'Показать все', noLocation: 'Регион не указан', verifySeller: 'Подтвердить продавца', noSellers: 'Нет продавцов, ожидающих проверки.', pendingListings: 'Объявления на ручной проверке', pendingListingsHelp: 'Проверьте объявления, если автоматическая проверка дала неоднозначный результат или недоступна.', noExplanation: 'Пояснение автоматической проверки отсутствует.', approve: 'Одобрить', reject: 'Отклонить', noListings: 'Нет объявлений, ожидающих ручной проверки.' },
};

export default function AdminDashboardPage() {
  const locale = useLocale();
  const text = copy[locale] || copy.en;
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [stats, setStats] = useState(null);
  const [pendingSellers, setPendingSellers] = useState([]);
  const [pendingProducts, setPendingProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (authLoading) return;
    if (!user || user.role !== 'admin') {
      router.replace(`/${locale}`);
      return;
    }

    Promise.all([
      adminApi.stats(),
      adminApi.farmers({ verified: 'false' }),
      adminApi.products({ status: 'pending_review', limit: 10 }),
    ]).then(([statsResponse, sellersResponse, productsResponse]) => {
      setStats(statsResponse.data);
      setPendingSellers((sellersResponse.data || []).slice(0, 5));
      setPendingProducts(productsResponse.data?.products || []);
    }).catch(() => {
      toast.error(text.loadError);
    }).finally(() => setLoading(false));
  }, [authLoading, user, router, locale, text.loadError]);

  const handleVerify = async (userId) => {
    try {
      await adminApi.verifyFarmer(userId);
      setPendingSellers(current => current.filter(seller => seller.user_id !== userId));
      toast.success(text.verified);
    } catch (error) {
      toast.error(error.response?.data?.error || text.verifyError);
    }
  };

  const moderateProduct = async (product, decision) => {
    const defaultReason = decision === 'approved'
      ? text.defaultApproval
      : '';
    const reason = window.prompt(
      decision === 'approved' ? text.approvalNote : text.rejectionNote,
      defaultReason
    );
    if (!reason?.trim()) return;
    try {
      await adminApi.moderateProduct(product.id, decision, reason.trim());
      setPendingProducts(current => current.filter(item => item.id !== product.id));
      toast.success(decision === 'approved' ? text.published : text.rejected);
    } catch (error) {
      toast.error(error.response?.data?.error || text.moderateError);
    }
  };

  if (authLoading || !user || user.role !== 'admin') return null;

  const platform = stats?.platform;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-7">
        <p className="text-sm font-semibold text-primary-700">{text.eyebrow}</p>
        <h1 className="text-2xl font-bold text-gray-900">{text.title}</h1>
      </div>

      <nav className="flex gap-2 mb-8 border-b border-gray-200 pb-4 overflow-x-auto">
        <AdminLink href={`/${locale}/admin`} icon={LayoutDashboard}>{text.dashboard}</AdminLink>
        <AdminLink href={`/${locale}/admin/users`} icon={Users}>{text.users}</AdminLink>
        <AdminLink href={`/${locale}/admin/farmers`} icon={CheckCircle2}>{text.sellers}</AdminLink>
        <AdminLink href={`/${locale}/products`} icon={Package}>{text.publicListings}</AdminLink>
      </nav>

      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {[1, 2, 3, 4].map(item => <div key={item} className="card p-4 h-20 animate-pulse bg-gray-100" />)}
        </div>
      ) : platform && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <Stat label={text.buyers} value={platform.buyers} />
          <Stat label={text.sellers} value={platform.farmers} />
          <Stat label={text.verifiedSellers} value={platform.verified_farmers} />
          <Stat label={text.activeListings} value={platform.active_products} />
        </div>
      )}

      <section className="card p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="font-bold text-gray-900">{text.pendingSellers}</h2>
            <p className="text-sm text-gray-600">{text.pendingSellersHelp}</p>
          </div>
          <Link href={`/${locale}/admin/farmers`} className="text-sm font-semibold text-primary-700 hover:underline">
            {text.viewAll}
          </Link>
        </div>

        {pendingSellers.length ? (
          <div className="space-y-3">
            {pendingSellers.map(seller => (
              <div key={seller.user_id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border border-gray-100 rounded-xl p-3">
                <div>
                  <p className="font-semibold text-gray-900">{seller.farm_name}</p>
                  <p className="text-sm text-gray-600">{seller.email} · {seller.farm_location || text.noLocation}</p>
                </div>
                <button onClick={() => handleVerify(seller.user_id)} className="btn-outline gap-2">
                  <CheckCircle2 className="w-4 h-4" /> {text.verifySeller}
                </button>
              </div>
            ))}
          </div>
        ) : (
          <p className="py-8 text-center text-gray-600">{text.noSellers}</p>
        )}
      </section>

      <section className="card p-5 mt-6">
        <div className="mb-4">
          <h2 className="font-bold text-gray-900">{text.pendingListings}</h2>
          <p className="text-sm text-gray-600">{text.pendingListingsHelp}</p>
        </div>

        {pendingProducts.length ? (
          <div className="space-y-3">
            {pendingProducts.map(product => (
              <div key={product.id} className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border border-gray-100 rounded-xl p-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="relative w-16 h-16 rounded-lg bg-gray-100 overflow-hidden flex-shrink-0">
                    {product.image_url && (
                      <Image
                        src={mediaUrl(product.image_url)}
                        alt={`${product.name} listing`}
                        fill
                        sizes="64px"
                        className="object-cover"
                      />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-gray-900">{product.name}</p>
                    <p className="text-xs text-gray-500">{product.farm_name} · {product.farmer_email}</p>
                    <p className="text-sm text-amber-800 mt-1 line-clamp-2">
                      {product.moderation_reason || text.noExplanation}
                    </p>
                  </div>
                </div>
                <div className="flex gap-2 flex-shrink-0">
                  <button
                    type="button"
                    onClick={() => moderateProduct(product, 'approved')}
                    className="btn-outline text-green-700"
                  >
                    {text.approve}
                  </button>
                  <button
                    type="button"
                    onClick={() => moderateProduct(product, 'rejected')}
                    className="btn-outline text-red-700"
                  >
                    {text.reject}
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="py-8 text-center text-gray-600">{text.noListings}</p>
        )}
      </section>
    </div>
  );
}

function AdminLink({ href, icon: Icon, children }) {
  return (
    <Link href={href} className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-100 whitespace-nowrap">
      <Icon className="w-4 h-4" /> {children}
    </Link>
  );
}

function Stat({ label, value }) {
  return (
    <div className="card p-4 text-center">
      <p className="text-2xl font-bold text-gray-900">{value || 0}</p>
      <p className="text-sm text-gray-600 mt-1">{label}</p>
    </div>
  );
}
