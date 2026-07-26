'use client';

import { useEffect, useState } from 'react';
import { useLocale } from 'next-intl';
import { useRouter } from 'next/navigation';
import { categories as categoriesApi, farmer as farmerApi, products as productsApi } from '../../../../../../lib/api';
import { useAuth } from '../../../../../../context/AuthContext';
import { Loader, Save } from 'lucide-react';
import toast from 'react-hot-toast';

const units = ['kg', 'g', 'liter', 'ml', 'piece', 'dozen', 'bunch', 'box', '500g', '250g', '100g'];

export default function EditProductPage({ params }) {
  const locale = useLocale();
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(null);

  useEffect(() => {
    if (authLoading) return;
    if (!user || !['farmer', 'admin'].includes(user.role)) {
      router.replace(`/${locale}/login`);
      return;
    }

    Promise.all([farmerApi.product(params.id), categoriesApi.list()])
      .then(([productResponse, categoryResponse]) => {
        const product = productResponse.data;
        setCategories(Array.isArray(categoryResponse.data) ? categoryResponse.data : []);
        setForm({
          name: product.name || '',
          description: product.description || '',
          price: product.price || '',
          sale_price: product.sale_price || '',
          sku: product.sku || '',
          stock_quantity: product.stock_quantity ?? 0,
          unit: product.unit || 'kg',
          category_id: product.category_id || '',
          is_organic: Boolean(product.is_organic),
          is_seasonal: Boolean(product.is_seasonal),
          harvest_date: product.harvest_date?.slice(0, 10) || '',
          expiry_date: product.expiry_date?.slice(0, 10) || '',
          status: product.status || 'draft',
        });
      })
      .catch(error => {
        toast.error(error.response?.data?.error || 'Failed to load product');
        router.replace(`/${locale}/farmer/products`);
      })
      .finally(() => setLoading(false));
  }, [authLoading, user, params.id, router, locale]);

  const updateField = (key, value) => setForm(current => ({ ...current, [key]: value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      await productsApi.update(params.id, {
        ...form,
        price: Number(form.price),
        sale_price: form.sale_price === '' ? null : Number(form.sale_price),
        stock_quantity: Number(form.stock_quantity),
        category_id: form.category_id || null,
        harvest_date: form.harvest_date || null,
        expiry_date: form.expiry_date || null,
      });
      toast.success('Product updated');
      router.push(`/${locale}/farmer/products`);
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to update product');
    } finally {
      setSaving(false);
    }
  };

  if (authLoading || loading || !form) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center">
        <Loader className="w-7 h-7 animate-spin text-primary-700" aria-label="Loading product" />
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Edit Product</h1>
      <form onSubmit={handleSubmit} className="space-y-6">
        <section className="card p-5 space-y-4">
          <h2 className="font-semibold text-gray-900">Product Details</h2>
          <label className="block text-sm font-medium text-gray-700">
            Product Name *
            <input required value={form.name} onChange={event => updateField('name', event.target.value)} className="input mt-1" />
          </label>
          <label className="block text-sm font-medium text-gray-700">
            Description
            <textarea value={form.description} onChange={event => updateField('description', event.target.value)} rows={4} className="input resize-none mt-1" />
          </label>
          <label className="block text-sm font-medium text-gray-700">
            Category
            <select value={form.category_id} onChange={event => updateField('category_id', event.target.value)} className="input mt-1">
              <option value="">Uncategorized</option>
              {categories.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}
            </select>
          </label>
        </section>

        <section className="card p-5 space-y-4">
          <h2 className="font-semibold text-gray-900">Pricing and Inventory</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block text-sm font-medium text-gray-700">
              Price (₼) *
              <input required type="number" min="0.01" step="0.01" value={form.price} onChange={event => updateField('price', event.target.value)} className="input mt-1" />
            </label>
            <label className="block text-sm font-medium text-gray-700">
              Sale Price (₼)
              <input type="number" min="0" step="0.01" value={form.sale_price} onChange={event => updateField('sale_price', event.target.value)} className="input mt-1" />
            </label>
            <label className="block text-sm font-medium text-gray-700">
              Stock
              <input type="number" min="0" step="1" value={form.stock_quantity} onChange={event => updateField('stock_quantity', event.target.value)} className="input mt-1" />
            </label>
            <label className="block text-sm font-medium text-gray-700">
              Unit
              <select value={form.unit} onChange={event => updateField('unit', event.target.value)} className="input mt-1">
                {units.map(unit => <option key={unit} value={unit}>{unit}</option>)}
              </select>
            </label>
          </div>
          <label className="block text-sm font-medium text-gray-700">
            SKU
            <input value={form.sku} onChange={event => updateField('sku', event.target.value)} className="input mt-1" />
          </label>
        </section>

        <section className="card p-5 space-y-4">
          <h2 className="font-semibold text-gray-900">Availability</h2>
          <div className="flex flex-wrap gap-5">
            <label className="flex items-center gap-2 text-sm text-gray-700">
              <input type="checkbox" checked={form.is_organic} onChange={event => updateField('is_organic', event.target.checked)} />
              Organic
            </label>
            <label className="flex items-center gap-2 text-sm text-gray-700">
              <input type="checkbox" checked={form.is_seasonal} onChange={event => updateField('is_seasonal', event.target.checked)} />
              Seasonal
            </label>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block text-sm font-medium text-gray-700">
              Harvest Date
              <input type="date" value={form.harvest_date} onChange={event => updateField('harvest_date', event.target.value)} className="input mt-1" />
            </label>
            <label className="block text-sm font-medium text-gray-700">
              Best Before
              <input type="date" value={form.expiry_date} onChange={event => updateField('expiry_date', event.target.value)} className="input mt-1" />
            </label>
          </div>
          <label className="block text-sm font-medium text-gray-700">
            Status
            <select value={form.status} onChange={event => updateField('status', event.target.value)} className="input mt-1">
              <option value="draft">Draft</option>
              <option value="published">Published</option>
              <option value="archived">Archived</option>
            </select>
          </label>
        </section>

        <div className="flex gap-3">
          <button type="submit" disabled={saving} className="btn-primary flex items-center gap-2">
            {saving ? <Loader className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
          <button type="button" onClick={() => router.back()} className="btn-outline">Cancel</button>
        </div>
      </form>
    </div>
  );
}
