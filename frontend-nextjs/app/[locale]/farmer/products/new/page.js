'use client';
import { useState, useEffect } from 'react';
import { useLocale } from 'next-intl';
import { useRouter } from 'next/navigation';
import { products as productsApi, categories as categoriesApi } from '../../../../../lib/api';
import { useAuth } from '../../../../../context/AuthContext';
import toast from 'react-hot-toast';
import { Upload, Loader } from 'lucide-react';
import api from '../../../../../lib/api';

export default function NewProductPage() {
  const locale = useLocale();
  const router = useRouter();
  const { user } = useAuth();
  const [categories, setCategories] = useState([]);
  const [saving, setSaving] = useState(false);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [form, setForm] = useState({
    name: '', description: '', price: '', sale_price: '',
    sku: '', stock_quantity: '', unit: 'kg', category_id: '',
    is_organic: false, is_seasonal: false, is_featured: false,
    harvest_date: '', expiry_date: '',
  });

  useEffect(() => {
    categoriesApi.list().then(r => setCategories(r.data)).catch(() => {});
  }, []);

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data: product } = await productsApi.create({
        ...form,
        price: parseFloat(form.price),
        sale_price: form.sale_price ? parseFloat(form.sale_price) : undefined,
        stock_quantity: parseInt(form.stock_quantity) || 0,
      });

      // Upload image if provided
      if (imageFile && product.id) {
        const formData = new FormData();
        formData.append('image', imageFile);
        formData.append('product_id', product.id);
        formData.append('is_primary', 'true');
        await api.post('/api/uploads/product-image', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      }

      toast.success('Product created!');
      router.push(`/${locale}/farmer/products`);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to create product');
    } finally {
      setSaving(false);
    }
  };

  const units = ['kg', 'g', 'liter', 'ml', 'piece', 'dozen', 'bunch', 'box', '500g', '250g', '100g'];

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold mb-6">Add New Product</h1>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Image */}
        <div className="card p-5">
          <h2 className="font-semibold mb-3">Product Image</h2>
          <label className="cursor-pointer block">
            {imagePreview ? (
              <img src={imagePreview} alt="Preview" className="w-40 h-40 object-cover rounded-xl mb-2" />
            ) : (
              <div className="w-40 h-40 border-2 border-dashed border-gray-200 rounded-xl flex flex-col items-center justify-center text-gray-400 hover:border-primary-400 transition-colors">
                <Upload className="w-8 h-8 mb-2" />
                <span className="text-sm">Upload image</span>
              </div>
            )}
            <input type="file" accept="image/*" onChange={handleImageChange} className="hidden" />
          </label>
        </div>

        {/* Basic info */}
        <div className="card p-5 space-y-4">
          <h2 className="font-semibold">Product Details</h2>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Product Name *</label>
            <input required value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} className="input" placeholder="e.g. Fresh Mountain Honey" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} rows={3} className="input resize-none" placeholder="Describe your product..." />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
            <select value={form.category_id} onChange={e => setForm(f => ({ ...f, category_id: e.target.value }))} className="input">
              <option value="">Select category</option>
              {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
        </div>

        {/* Pricing & Stock */}
        <div className="card p-5 space-y-4">
          <h2 className="font-semibold">Pricing & Stock</h2>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Price (₼) *</label>
              <input required type="number" step="0.01" min="0" value={form.price} onChange={e => setForm(f => ({ ...f, price: e.target.value }))} className="input" placeholder="0.00" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Sale Price (₼)</label>
              <input type="number" step="0.01" min="0" value={form.sale_price} onChange={e => setForm(f => ({ ...f, sale_price: e.target.value }))} className="input" placeholder="0.00" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Unit</label>
              <select value={form.unit} onChange={e => setForm(f => ({ ...f, unit: e.target.value }))} className="input">
                {units.map(u => <option key={u} value={u}>{u}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Stock Quantity</label>
              <input type="number" min="0" value={form.stock_quantity} onChange={e => setForm(f => ({ ...f, stock_quantity: e.target.value }))} className="input" placeholder="0" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">SKU (optional)</label>
            <input value={form.sku} onChange={e => setForm(f => ({ ...f, sku: e.target.value }))} className="input" placeholder="e.g. HONEY-001" />
          </div>
        </div>

        {/* Farm attributes */}
        <div className="card p-5 space-y-4">
          <h2 className="font-semibold">Farm Attributes</h2>
          <div className="flex flex-wrap gap-4">
            {[
              { key: 'is_organic', label: '🌱 Organic' },
              { key: 'is_seasonal', label: '🍂 Seasonal' },
              { key: 'is_featured', label: '⭐ Feature this product' },
            ].map(({ key, label }) => (
              <label key={key} className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={form[key]} onChange={e => setForm(f => ({ ...f, [key]: e.target.checked }))} className="rounded text-primary-600" />
                <span className="text-sm">{label}</span>
              </label>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Harvest Date</label>
              <input type="date" value={form.harvest_date} onChange={e => setForm(f => ({ ...f, harvest_date: e.target.value }))} className="input" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Best Before Date</label>
              <input type="date" value={form.expiry_date} onChange={e => setForm(f => ({ ...f, expiry_date: e.target.value }))} className="input" />
            </div>
          </div>
        </div>

        <div className="flex gap-3">
          <button type="submit" disabled={saving} className="btn-primary flex items-center gap-2">
            {saving ? <><Loader className="w-4 h-4 animate-spin" /> Saving...</> : 'Create Product'}
          </button>
          <button type="button" onClick={() => router.back()} className="btn-ghost">Cancel</button>
        </div>
      </form>
    </div>
  );
}
