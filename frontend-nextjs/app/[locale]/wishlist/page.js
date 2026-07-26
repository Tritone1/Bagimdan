'use client';
import { useState, useEffect } from 'react';
import { useLocale } from 'next-intl';
import Link from 'next/link';
import Image from 'next/image';
import { wishlist as wishlistApi, mediaUrl } from '../../../lib/api';
import { useAuth } from '../../../context/AuthContext';
import { useCart } from '../../../context/CartContext';
import { Heart, ShoppingCart, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';

export default function WishlistPage() {
  const locale = useLocale();
  const { user } = useAuth();
  const { addToCart } = useCart();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    wishlistApi.get().then(r => setItems(r.data)).catch(() => {}).finally(() => setLoading(false));
  }, [user]);

  const handleRemove = async (productId) => {
    await wishlistApi.remove(productId);
    setItems(prev => prev.filter(i => i.product_id !== productId));
    toast.success('Removed from wishlist');
  };

  const handleAddToCart = async (item) => {
    await addToCart(item.product_id, 1);
    await handleRemove(item.product_id);
  };

  if (!user) return <div className="text-center py-16"><Link href={`/${locale}/login`} className="btn-primary">Login to view wishlist</Link></div>;

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold mb-6 flex items-center gap-2">
        <Heart className="w-6 h-6 text-red-500 fill-red-500" />
        My Wishlist ({items.length})
      </h1>

      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[1,2,3,4].map(i => <div key={i} className="card animate-pulse aspect-square" />)}
        </div>
      ) : items.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <Heart className="w-12 h-12 mx-auto mb-3" />
          <p>Your wishlist is empty</p>
          <Link href={`/${locale}/products`} className="btn-primary mt-4">Browse Products</Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {items.map(item => (
            <div key={item.id} className="card group">
              <Link href={`/${locale}/products/${item.product_id}`} className="relative block aspect-square bg-gray-100">
                {item.image_url ? (
                  <Image src={mediaUrl(item.image_url)} alt={item.name} fill className="object-cover group-hover:scale-105 transition-transform" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-4xl">🌾</div>
                )}
              </Link>
              <div className="p-3">
                <p className="text-xs text-primary-600 mb-0.5">{item.farm_name}</p>
                <Link href={`/${locale}/products/${item.product_id}`} className="font-medium text-sm text-gray-900 hover:text-primary-600 line-clamp-2">{item.name}</Link>
                <p className="text-sm font-bold mt-1">₼{parseFloat(item.sale_price || item.price).toFixed(2)}</p>
                <div className="flex gap-2 mt-2">
                  <button onClick={() => handleAddToCart(item)} className="flex-1 flex items-center justify-center gap-1 text-xs bg-primary-600 text-white rounded-xl py-1.5 hover:bg-primary-700 transition-colors">
                    <ShoppingCart className="w-3.5 h-3.5" /> Add to Cart
                  </button>
                  <button onClick={() => handleRemove(item.product_id)} className="p-1.5 text-gray-400 hover:text-red-500 transition-colors rounded-xl hover:bg-red-50">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
