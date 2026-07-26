'use client';
import { useState, useEffect } from 'react';
import { useLocale } from 'next-intl';
import Link from 'next/link';
import { stores as storesApi, products as productsApi, mediaUrl } from '../../../../lib/api';
import ProductCard from '../../../../components/ProductCard';
import { MapPin, Star, CheckCircle2, Leaf } from 'lucide-react';

export default function FarmProfilePage({ params }) {
  const locale = useLocale();
  const [farm, setFarm] = useState(null);
  const [farmProducts, setFarmProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      storesApi.get(params.userId),
      productsApi.list({ farmer_id: params.userId, limit: 20 }),
    ]).then(([farmRes, prodRes]) => {
      setFarm(farmRes.data);
      setFarmProducts(prodRes.data.products);
    }).catch(() => {}).finally(() => setLoading(false));
  }, [params.userId]);

  if (loading) return <div className="max-w-5xl mx-auto px-4 py-8 animate-pulse"><div className="h-40 bg-gray-200 rounded-2xl" /></div>;
  if (!farm) return <div className="text-center py-16 text-gray-400">Farm not found</div>;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Farm header */}
      <div className="card p-6 mb-8">
        <div className="flex items-start gap-5">
          <div className="w-20 h-20 rounded-2xl bg-primary-100 flex items-center justify-center text-4xl overflow-hidden flex-shrink-0">
            {farm.profile_image ? (
              <img src={mediaUrl(farm.profile_image)} alt={farm.farm_name} className="w-full h-full object-cover" />
            ) : '🌾'}
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-2xl font-bold">{farm.farm_name}</h1>
              {farm.is_verified && (
                <span className="badge-verified text-sm"><CheckCircle2 className="w-3.5 h-3.5" /> Verified Farm</span>
              )}
            </div>
            {farm.farm_location && (
              <p className="text-gray-500 flex items-center gap-1 mt-1 text-sm">
                <MapPin className="w-3.5 h-3.5" /> {farm.farm_location}
              </p>
            )}
            <div className="flex items-center gap-4 text-sm text-gray-600 mt-2">
              {parseFloat(farm.avg_rating) > 0 && (
                <span className="flex items-center gap-1">
                  <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                  {parseFloat(farm.avg_rating).toFixed(1)} ({farm.review_count} reviews)
                </span>
              )}
              <span>{farm.product_count} products</span>
            </div>
            {farm.farm_description && <p className="text-gray-600 mt-3 text-sm">{farm.farm_description}</p>}
            {farm.farm_bio && <p className="text-gray-500 mt-2 text-sm italic">{farm.farm_bio}</p>}
          </div>
        </div>
      </div>

      {/* Products */}
      <h2 className="text-xl font-bold mb-4">Products from {farm.farm_name}</h2>
      {farmProducts.length === 0 ? (
        <div className="text-center py-10 text-gray-400">No products listed yet.</div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
          {farmProducts.map(p => <ProductCard key={p.id} product={p} />)}
        </div>
      )}
    </div>
  );
}
