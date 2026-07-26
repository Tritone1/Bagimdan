'use client';
import { useState, useEffect } from 'react';
import { useLocale } from 'next-intl';
import Link from 'next/link';
import Image from 'next/image';
import { stores as storesApi, mediaUrl } from '../../../lib/api';
import { Star, Leaf, MapPin, Search } from 'lucide-react';

function hasCertifications(value) {
  if (Array.isArray(value)) {
    return value.length > 0;
  }

  if (value && typeof value === 'object') {
    return Object.keys(value).length > 0;
  }

  if (typeof value !== 'string' || !value.trim()) {
    return false;
  }

  try {
    const parsed = JSON.parse(value);

    if (Array.isArray(parsed)) {
      return parsed.length > 0;
    }

    return Boolean(parsed && typeof parsed === 'object' && Object.keys(parsed).length);
  } catch {
    return false;
  }
}

export default function FarmsPage() {
  const locale = useLocale();
  const [farms, setFarms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    storesApi.list({ limit: 50 })
      .then(r => setFarms(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const filtered = farms.filter(f =>
    !searchQuery ||
    f.farm_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    f.farm_location?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="text-center mb-10">
        <h1 className="text-3xl font-bold text-gray-900 mb-3">🌾 Our Farms</h1>
        <p className="text-gray-500 max-w-lg mx-auto">Meet the local Azerbaijani farmers behind your food. All farms are verified by our team.</p>
      </div>

      {/* Search */}
      <div className="relative max-w-sm mx-auto mb-8">
        <Search className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
        <input
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
          placeholder="Search farms or location..."
          className="w-full pl-10 pr-4 py-2 rounded-xl border border-gray-200 text-sm focus:border-primary-400 focus:ring-1 focus:ring-primary-400"
        />
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {[1,2,3,4,5,6,7,8].map(i => (
            <div key={i} className="card p-5 animate-pulse">
              <div className="w-16 h-16 rounded-2xl bg-gray-200 mb-3" />
              <div className="h-4 bg-gray-200 rounded w-3/4 mb-2" />
              <div className="h-3 bg-gray-100 rounded w-1/2" />
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 text-gray-400">No farms found</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {filtered.map(farm => (
            <Link key={farm.user_id} href={`/${locale}/farms/${farm.user_id}`} className="card p-5 hover:shadow-md transition-shadow group">
              <div className="w-16 h-16 rounded-2xl bg-primary-100 flex items-center justify-center text-3xl mb-3 overflow-hidden">
                {farm.profile_image ? (
                  <img src={mediaUrl(farm.profile_image)} alt={farm.farm_name} className="w-full h-full object-cover" />
                ) : '🌾'}
              </div>
              <h3 className="font-semibold text-gray-900 group-hover:text-primary-600 transition-colors">{farm.farm_name}</h3>
              {farm.farm_location && (
                <p className="text-xs text-gray-500 flex items-center gap-1 mt-0.5">
                  <MapPin className="w-3 h-3" /> {farm.farm_location}
                </p>
              )}
              <p className="text-xs text-gray-500 mt-1 line-clamp-2">{farm.farm_description}</p>
              <div className="flex items-center gap-3 text-xs text-gray-500 mt-3">
                {parseFloat(farm.avg_rating) > 0 && (
                  <span className="flex items-center gap-0.5">
                    <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                    {parseFloat(farm.avg_rating).toFixed(1)}
                  </span>
                )}
                <span>{farm.product_count} products</span>
              </div>
              {hasCertifications(farm.certifications) && (
                <span className="badge-organic mt-2 text-xs"><Leaf className="w-3 h-3" /> Certified</span>
              )}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
