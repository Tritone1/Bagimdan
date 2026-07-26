'use client';
import { useState, useEffect } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';
import { farmer as farmerApi, products as productsApi, mediaUrl } from '../../../../lib/api';
import { useAuth } from '../../../../context/AuthContext';
import { Plus, Edit2, Eye, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';

export default function FarmerProductsPage() {
  const locale = useLocale();
  const t = useTranslations('farmer');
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
    if (!window.confirm(`Archive ${product.name}?`)) return;
    try {
      await productsApi.delete(product.id);
      setProducts(current => statusFilter && statusFilter !== 'archived'
        ? current.filter(item => item.id !== product.id)
        : current.map(item => item.id === product.id ? { ...item, status: 'archived' } : item));
      toast.success('Product archived');
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to archive product');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">{t('myProducts')}</h1>
        <Link href={`/${locale}/farmer/products/new`} className="btn-primary flex items-center gap-2">
          <Plus className="w-4 h-4" /> {t('addProduct')}
        </Link>
      </div>

      <div className="flex gap-2 mb-6">
        {['', 'published', 'draft', 'archived'].map(s => (
          <button key={s} onClick={() => setStatusFilter(s)} className={`px-3 py-1.5 rounded-full text-sm capitalize ${statusFilter === s ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-600'}`}>
            {s || 'All'}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-2">
          {[1,2,3].map(i => <div key={i} className="card h-14 animate-pulse" />)}
        </div>
      ) : products.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <p>No products yet</p>
          <Link href={`/${locale}/farmer/products/new`} className="btn-primary mt-4">Add your first product</Link>
        </div>
      ) : (
        <div className="card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Product</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Price</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Stock</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Status</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {products.map(p => (
                <tr key={p.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-gray-100 flex items-center justify-center text-sm overflow-hidden flex-shrink-0">
                        {p.image_url ? <img src={mediaUrl(p.image_url)} alt={p.name} className="w-full h-full object-cover" /> : '🌾'}
                      </div>
                      <div>
                        <p className="font-medium">{p.name}</p>
                        <p className="text-xs text-gray-400">{p.category_name}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">₼{parseFloat(p.price).toFixed(2)} / {p.unit}</td>
                  <td className="px-4 py-3">
                    <span className={p.stock_quantity < 5 ? 'text-red-600 font-medium' : ''}>{p.stock_quantity}</span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`text-xs px-2 py-0.5 rounded-full ${p.status === 'published' ? 'bg-green-100 text-green-700' : p.status === 'draft' ? 'bg-yellow-100 text-yellow-700' : 'bg-gray-100 text-gray-500'}`}>
                      {p.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2">
                      {p.status === 'published' && (
                        <Link title="View product" href={`/${locale}/products/${p.id}`} className="p-1.5 text-gray-400 hover:text-primary-600 transition-colors"><Eye className="w-4 h-4" /></Link>
                      )}
                      <Link href={`/${locale}/farmer/products/${p.id}/edit`} className="p-1.5 text-gray-400 hover:text-primary-600 transition-colors"><Edit2 className="w-4 h-4" /></Link>
                      {p.status !== 'archived' && (
                        <button title="Archive product" onClick={() => handleArchive(p)} className="p-1.5 text-gray-400 hover:text-red-600 transition-colors"><Trash2 className="w-4 h-4" /></button>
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
