'use client';
import { useState, useEffect } from 'react';
import { useLocale } from 'next-intl';
import Image from 'next/image';
import Link from 'next/link';
import { farmer as farmerApi, products as productsApi, mediaUrl } from '../../../../lib/api';
import { useAuth } from '../../../../context/AuthContext';
import { Plus, Edit2, Eye, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { localizedCategory, localizedStatus, localizedUnit } from '../../../../lib/localization';

const copy = {
  en: { archiveQuestion: 'Archive', archived: 'Listing archived', archiveError: 'Failed to archive listing', title: 'My Listings', subtitle: 'Manage the advertisements buyers can contact you about.', new: 'New Listing', all: 'All', empty: 'No listings yet', first: 'Create your first listing', listing: 'Listing', price: 'Advertised Price', quantity: 'Available Qty.', status: 'Status', actions: 'Actions', view: 'View public listing', edit: 'Edit listing', archive: 'Archive listing' },
  az: { archiveQuestion: 'Arxivləşdirilsin:', archived: 'Elan arxivləşdirildi', archiveError: 'Elanı arxivləşdirmək mümkün olmadı', title: 'Elanlarım', subtitle: 'Alıcıların əlaqə saxlaya biləcəyi elanları idarə edin.', new: 'Yeni elan', all: 'Hamısı', empty: 'Hələ elan yoxdur', first: 'İlk elanınızı yaradın', listing: 'Elan', price: 'Elan qiyməti', quantity: 'Mövcud miqdar', status: 'Status', actions: 'Əməliyyatlar', view: 'İctimai elana bax', edit: 'Elanı redaktə et', archive: 'Elanı arxivləşdir' },
  ru: { archiveQuestion: 'Переместить в архив:', archived: 'Объявление перемещено в архив', archiveError: 'Не удалось архивировать объявление', title: 'Мои объявления', subtitle: 'Управляйте объявлениями, по которым покупатели могут связаться с вами.', new: 'Новое объявление', all: 'Все', empty: 'Объявлений пока нет', first: 'Создать первое объявление', listing: 'Объявление', price: 'Цена', quantity: 'Количество', status: 'Статус', actions: 'Действия', view: 'Открыть публичное объявление', edit: 'Редактировать объявление', archive: 'Архивировать объявление' },
};

export default function FarmerProductsPage() {
  const locale = useLocale();
  const text = copy[locale] || copy.en;
  const { user } = useAuth();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');

  useEffect(() => {
    if (!user) return;
    farmerApi.products({ status: statusFilter || undefined })
      .then(r => setProducts(r.data.products))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user, statusFilter]);

  const handleArchive = async (product) => {
    if (!window.confirm(`${text.archiveQuestion} ${product.name}?`)) return;
    try {
      await productsApi.delete(product.id);
      setProducts(current => statusFilter && statusFilter !== 'archived'
        ? current.filter(item => item.id !== product.id)
        : current.map(item => item.id === product.id ? { ...item, status: 'archived' } : item));
      toast.success(text.archived);
    } catch (error) {
      toast.error(error.response?.data?.error || text.archiveError);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{text.title}</h1>
          <p className="text-sm text-gray-600">{text.subtitle}</p>
        </div>
        <Link href={`/${locale}/farmer/products/new`} className="btn-primary flex items-center gap-2">
          <Plus className="w-4 h-4" /> {text.new}
        </Link>
      </div>

      <div className="flex gap-2 mb-6">
        {['', 'published', 'pending_review', 'rejected', 'draft', 'archived'].map(s => (
          <button key={s} onClick={() => setStatusFilter(s)} className={`px-3 py-1.5 rounded-full text-sm capitalize ${statusFilter === s ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-600'}`}>
            {s ? localizedStatus(s, locale) : text.all}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-2">
          {[1,2,3].map(i => <div key={i} className="card h-14 animate-pulse" />)}
        </div>
      ) : products.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <p>{text.empty}</p>
          <Link href={`/${locale}/farmer/products/new`} className="btn-primary mt-4">{text.first}</Link>
        </div>
      ) : (
        <div className="card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>
                <th className="text-left px-4 py-3 font-medium text-gray-600">{text.listing}</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">{text.price}</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">{text.quantity}</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">{text.status}</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">{text.actions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {products.map(p => (
                <tr key={p.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="relative w-8 h-8 rounded-lg bg-gray-100 flex items-center justify-center text-sm overflow-hidden flex-shrink-0">
                        {p.image_url ? (
                          <Image
                            src={mediaUrl(p.image_url)}
                            alt={p.name}
                            fill
                            sizes="32px"
                            className="object-cover"
                          />
                        ) : '🌾'}
                      </div>
                      <div>
                        <p className="font-medium">{p.name}</p>
                        <p className="text-xs text-gray-400">{localizedCategory(p, locale)}</p>
                        {p.moderation_reason && ['pending_review', 'rejected'].includes(p.status) && (
                          <p
                            title={p.moderation_reason}
                            className={`text-xs mt-1 max-w-xs truncate ${
                              p.status === 'rejected' ? 'text-red-700' : 'text-amber-700'
                            }`}
                          >
                            {p.moderation_reason}
                          </p>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">₼{parseFloat(p.price).toFixed(2)} / {localizedUnit(p.unit, locale)}</td>
                  <td className="px-4 py-3">
                    <span className={p.stock_quantity < 5 ? 'text-red-600 font-medium' : ''}>{p.stock_quantity}</span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`text-xs px-2 py-0.5 rounded-full ${
                      p.status === 'published'
                        ? 'bg-green-100 text-green-700'
                        : p.status === 'rejected'
                          ? 'bg-red-100 text-red-700'
                          : ['draft', 'pending_review'].includes(p.status)
                            ? 'bg-yellow-100 text-yellow-700'
                            : 'bg-gray-100 text-gray-500'
                    }`}>
                      {localizedStatus(p.status, locale)}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2">
                      {p.status === 'published' && (
                        <Link title={text.view} href={`/${locale}/products/${p.id}`} className="p-1.5 text-gray-400 hover:text-primary-600 transition-colors"><Eye className="w-4 h-4" /></Link>
                      )}
                      <Link title={text.edit} href={`/${locale}/farmer/products/${p.id}/edit`} className="p-1.5 text-gray-400 hover:text-primary-600 transition-colors"><Edit2 className="w-4 h-4" /></Link>
                      {p.status !== 'archived' && (
                        <button title={text.archive} onClick={() => handleArchive(p)} className="p-1.5 text-gray-400 hover:text-red-600 transition-colors"><Trash2 className="w-4 h-4" /></button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
