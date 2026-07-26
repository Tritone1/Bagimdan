'use client';
import Link from 'next/link';
import Image from 'next/image';
import { useLocale } from 'next-intl';
import { Star, ShoppingCart, Heart, Leaf, Calendar, Scale } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { wishlist as wishlistApi, mediaUrl } from '../lib/api';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { useComparison } from '../context/ComparisonContext';

export default function ProductCard({ product }) {
  const locale = useLocale();
  const { addToCart } = useCart();
  const { user } = useAuth();
  const [wishlisted, setWishlisted] = useState(false);
  const [adding, setAdding] = useState(false);
  const { toggleComparison, isInComparison } = useComparison();
  const compared = isInComparison(product.id);

  const price = parseFloat(product.sale_price || product.price);
  const originalPrice = product.sale_price ? parseFloat(product.price) : null;
  const rating = parseFloat(product.avg_rating || 0);
  const hasDiscount = product.sale_price && parseFloat(product.sale_price) < parseFloat(product.price);

  const handleAddToCart = async (e) => {
    e.preventDefault();
    if (!user) { toast.error('Please login to add items to cart'); return; }
    setAdding(true);
    await addToCart(product.id, 1);
    setAdding(false);
  };

  const handleWishlist = async (e) => {
    e.preventDefault();
    if (!user) { toast.error('Please login to save items'); return; }
    try {
      if (wishlisted) {
        await wishlistApi.remove(product.id);
        setWishlisted(false);
        toast.success('Removed from wishlist');
      } else {
        await wishlistApi.add(product.id);
        setWishlisted(true);
        toast.success('Saved to wishlist!');
      }
    } catch (err) {
      toast.error('Failed to update wishlist');
    }
  };

  const handleComparison = (e) => {
    e.preventDefault();
    e.stopPropagation();
    const selected = toggleComparison(product.id);
    toast.success(selected ? 'Added to comparison' : 'Removed from comparison');
  };

  return (
    <Link href={`/${locale}/products/${product.id}`} className="card group hover:shadow-md transition-shadow">
      <div className="relative aspect-square bg-gray-100">
        {product.image_url ? (
          <Image
            src={mediaUrl(product.image_url)}
            alt={product.name}
            fill
            className="object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-5xl bg-gradient-to-br from-green-50 to-green-100">
            {getCategoryEmoji(product.category_slug)}
          </div>
        )}

        {/* Badges */}
        <div className="absolute top-2 left-2 flex flex-col gap-1">
          {product.is_organic && (
            <span className="badge-organic text-xs">
              <Leaf className="w-3 h-3" /> Organic
            </span>
          )}
          {product.is_seasonal && (
            <span className="badge-seasonal text-xs">
              <Calendar className="w-3 h-3" /> Seasonal
            </span>
          )}
          {hasDiscount && (
            <span className="bg-red-500 text-white text-xs px-2 py-0.5 rounded-full font-medium">
              -{Math.round((1 - price / parseFloat(product.price)) * 100)}%
            </span>
          )}
        </div>

        {/* Wishlist button */}
        <button
          onClick={handleWishlist}
          className="absolute top-2 right-2 p-1.5 bg-white rounded-full shadow-sm hover:bg-red-50 transition-colors"
          title="Add to wishlist"
        >
          <Heart className={`w-4 h-4 ${wishlisted ? 'fill-red-500 text-red-500' : 'text-gray-400'}`} />
        </button>
        <button
          onClick={handleComparison}
          className={`absolute top-11 right-2 p-1.5 rounded-full shadow-sm transition-colors ${
            compared ? 'bg-indigo-600 text-white' : 'bg-white text-gray-400 hover:bg-indigo-50'
          }`}
          title={compared ? 'Remove from comparison' : 'Add to comparison'}
        >
          <Scale className="w-4 h-4" />
        </button>

        {product.stock_quantity === 0 && (
          <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
            <span className="bg-white text-gray-800 text-sm font-medium px-3 py-1 rounded-full">Out of Stock</span>
          </div>
        )}
      </div>

      <div className="p-3">
        {/* Farm name */}
        {product.farm_name && (
          <p className="text-xs text-primary-600 font-medium mb-1 truncate">{product.farm_name}</p>
        )}

        {/* Product name */}
        <h3 className="font-semibold text-gray-900 text-sm leading-tight mb-1 line-clamp-2">{product.name}</h3>

        {/* Rating */}
        {parseFloat(product.review_count) > 0 && (
          <div className="flex items-center gap-1 mb-2">
            <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
            <span className="text-xs text-gray-600">{rating.toFixed(1)} ({product.review_count})</span>
          </div>
        )}

        {/* Price & Unit */}
        <div className="flex items-center justify-between mt-2">
          <div>
            <span className="text-base font-bold text-gray-900">₼{price.toFixed(2)}</span>
            {originalPrice && (
              <span className="text-xs text-gray-400 line-through ml-1">₼{originalPrice.toFixed(2)}</span>
            )}
            <span className="text-xs text-gray-500 ml-1">/ {product.unit}</span>
          </div>

          <button
            onClick={handleAddToCart}
            disabled={adding || product.stock_quantity === 0}
            className="p-2 bg-primary-600 text-white rounded-xl hover:bg-primary-700 transition-colors disabled:opacity-50"
            title="Add to cart"
          >
            <ShoppingCart className="w-4 h-4" />
          </button>
        </div>
      </div>
    </Link>
  );
}

function getCategoryEmoji(slug) {
  const map = {
    dairy: '🥛', meat: '🥩', honey: '🍯', vegetables: '🥕',
    fruits: '🍎', eggs: '🥚', grains: '🌾', herbs: '🌿', nuts: '🥜', organic: '✅',
  };
  return map[slug] || '🌾';
}
