'use client';
import { useState, useEffect } from 'react';
import { useLocale } from 'next-intl';
import Image from 'next/image';
import Link from 'next/link';
import { products as productsApi, reviews as reviewsApi, mediaUrl } from '../../../../lib/api';
import { useCart } from '../../../../context/CartContext';
import { useAuth } from '../../../../context/AuthContext';
import {
  Star, ShoppingCart, Heart, Truck, RotateCcw, Award,
  Leaf, Calendar, CheckCircle, Minus, Plus
} from 'lucide-react';
import toast from 'react-hot-toast';
import BackInStockSubscriber from '../../../../components/BackInStockSubscriber';
import PreOrderButton from '../../../../components/PreOrderButton';

export default function ProductDetailPage({ params }) {
  const locale = useLocale();
  const { addToCart } = useCart();
  const { user } = useAuth();
  const [product, setProduct] = useState(null);
  const [reviewData, setReviewData] = useState({ reviews: [], stats: {} });
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('description');
  const [reviewForm, setReviewForm] = useState({ rating: 5, title: '', review: '' });
  const [submittingReview, setSubmittingReview] = useState(false);
  const [selectedImage, setSelectedImage] = useState(0);

  useEffect(() => {
    Promise.all([
      productsApi.get(params.id),
      reviewsApi.list(params.id, { limit: 10 }),
    ]).then(([pRes, rRes]) => {
      setProduct(pRes.data);
      setReviewData(rRes.data);
    }).catch(() => {}).finally(() => setLoading(false));
  }, [params.id]);

  const handleAddToCart = async () => {
    if (!user) { toast.error('Please login to add to cart'); return; }
    await addToCart(product.id, quantity);
  };

  const handleReview = async (e) => {
    e.preventDefault();
    if (!user) { toast.error('Please login to leave a review'); return; }
    setSubmittingReview(true);
    try {
      await reviewsApi.create({ product_id: product.id, ...reviewForm });
      toast.success('Review submitted!');
      const rRes = await reviewsApi.list(params.id, { limit: 10 });
      setReviewData(rRes.data);
      setReviewForm({ rating: 5, title: '', review: '' });
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to submit review');
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) return (
    <div className="max-w-6xl mx-auto px-4 py-8 animate-pulse">
      <div className="grid md:grid-cols-2 gap-8">
        <div className="aspect-square bg-gray-200 rounded-2xl" />
        <div className="space-y-4">
          <div className="h-6 bg-gray-200 rounded w-3/4" />
          <div className="h-8 bg-gray-200 rounded w-1/2" />
        </div>
      </div>
    </div>
  );

  if (!product) return <div className="text-center py-20 text-gray-400">Product not found</div>;

  const price = parseFloat(product.sale_price || product.price);
  const hasDiscount = product.sale_price && parseFloat(product.sale_price) < parseFloat(product.price);
  const rating = parseFloat(product.avg_rating || 0);
  const allImages = product.images?.length ? product.images : [{ image_url: product.image_url }];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="grid md:grid-cols-2 gap-10 mb-12">
        {/* Images */}
        <div>
          <div className="relative aspect-square rounded-2xl overflow-hidden bg-gray-100 mb-3">
            {allImages[selectedImage]?.image_url ? (
              <Image
                src={mediaUrl(allImages[selectedImage].image_url)}
                alt={product.name}
                fill className="object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-8xl">🌾</div>
            )}
            {product.is_organic && (
              <span className="absolute top-3 left-3 badge-organic">
                <Leaf className="w-3 h-3" /> Organic
              </span>
            )}
          </div>
          {allImages.length > 1 && (
            <div className="flex gap-2">
              {allImages.map((img, i) => (
                <button key={i} onClick={() => setSelectedImage(i)} className={`w-16 h-16 rounded-xl overflow-hidden border-2 transition-colors ${selectedImage === i ? 'border-primary-500' : 'border-transparent'}`}>
                  <Image src={mediaUrl(img.image_url)} alt="" width={64} height={64} className="object-cover w-full h-full" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Product Info */}
        <div>
          {product.farm_name && (
            <Link href={`/${locale}/farms/${product.farmer_user_id}`} className="text-primary-600 text-sm font-medium hover:underline">
              🌾 {product.farm_name}
              {product.is_verified && <span className="ml-1 badge-verified text-xs">✓ Verified</span>}
            </Link>
          )}

          <h1 className="text-2xl md:text-3xl font-bold text-gray-900 mt-2 mb-3">{product.name}</h1>

          {rating > 0 && (
            <div className="flex items-center gap-2 mb-4">
              <div className="flex items-center">
                {[1,2,3,4,5].map(s => (
                  <Star key={s} className={`w-4 h-4 ${s <= Math.round(rating) ? 'fill-amber-400 text-amber-400' : 'text-gray-200'}`} />
                ))}
              </div>
              <span className="text-sm text-gray-600">{rating.toFixed(1)} ({product.review_count} reviews)</span>
            </div>
          )}

          <div className="flex items-baseline gap-2 mb-6">
            <span className="text-3xl font-bold text-gray-900">₼{price.toFixed(2)}</span>
            {hasDiscount && <span className="text-xl text-gray-400 line-through">₼{parseFloat(product.price).toFixed(2)}</span>}
            <span className="text-gray-500">/ {product.unit}</span>
          </div>

          {/* Badges */}
          <div className="flex flex-wrap gap-2 mb-6">
            {product.is_organic && <span className="badge-organic"><Leaf className="w-3 h-3" /> Organic</span>}
            {product.is_seasonal && <span className="badge-seasonal"><Calendar className="w-3 h-3" /> Seasonal</span>}
            {product.harvest_date && <span className="bg-green-50 text-green-700 text-xs px-2 py-0.5 rounded-full">Harvested: {new Date(product.harvest_date).toLocaleDateString()}</span>}
            {product.stock_quantity < 10 && product.stock_quantity > 0 && (
              <span className="bg-orange-100 text-orange-700 text-xs px-2 py-0.5 rounded-full">Only {product.stock_quantity} left!</span>
            )}
          </div>

          {/* Quantity + Cart */}
          {product.stock_quantity > 0 ? (
            <div className="flex items-center gap-3 mb-6">
              <div className="flex items-center border border-gray-200 rounded-xl overflow-hidden">
                <button onClick={() => setQuantity(q => Math.max(1, q - 1))} className="px-3 py-2 hover:bg-gray-50 transition-colors">
                  <Minus className="w-4 h-4" />
                </button>
                <span className="px-4 py-2 font-medium min-w-[3rem] text-center">{quantity}</span>
                <button onClick={() => setQuantity(q => Math.min(product.stock_quantity, q + 1))} className="px-3 py-2 hover:bg-gray-50 transition-colors">
                  <Plus className="w-4 h-4" />
                </button>
              </div>
              <button onClick={handleAddToCart} className="btn-primary flex-1 flex items-center justify-center gap-2">
                <ShoppingCart className="w-4 h-4" /> Add to Cart
              </button>
            </div>
          ) : (
            <div className="space-y-3 mb-6">
              <BackInStockSubscriber
                productId={product.id}
                productName={product.name}
                inStock={false}
              />
              <PreOrderButton
                productId={product.id}
                productName={product.name}
                expectedDate={product.available_from}
              />
            </div>
          )}

          {/* Delivery info */}
          <div className="space-y-2 text-sm text-gray-600 border-t border-gray-100 pt-4">
            <div className="flex items-center gap-2">
              <Truck className="w-4 h-4 text-primary-600" /> Free delivery on orders over ₼20
            </div>
            <div className="flex items-center gap-2">
              <RotateCcw className="w-4 h-4 text-primary-600" /> Fresh guaranteed or money back
            </div>
            {product.farm_location && (
              <div className="flex items-center gap-2">
                <Award className="w-4 h-4 text-primary-600" /> From {product.farm_location}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200 mb-6">
        <div className="flex gap-6">
          {['description', 'reviews'].map(t => (
            <button key={t} onClick={() => setTab(t)} className={`pb-3 text-sm font-medium capitalize transition-colors border-b-2 ${tab === t ? 'border-primary-600 text-primary-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
              {t} {t === 'reviews' && `(${product.review_count || 0})`}
            </button>
          ))}
        </div>
      </div>

      {tab === 'description' && (
        <div className="prose max-w-none text-gray-600">
          <p>{product.description || 'No description provided.'}</p>
          {product.expiry_date && <p className="text-sm mt-4 text-gray-500">Best before: {new Date(product.expiry_date).toLocaleDateString()}</p>}
        </div>
      )}

      {tab === 'reviews' && (
        <div>
          {/* Stats */}
          {parseFloat(reviewData.stats?.total) > 0 && (
            <div className="flex items-center gap-6 mb-6 p-4 bg-gray-50 rounded-2xl">
              <div className="text-center">
                <div className="text-4xl font-bold">{parseFloat(reviewData.stats.avg_rating).toFixed(1)}</div>
                <div className="flex justify-center mt-1">
                  {[1,2,3,4,5].map(s => (
                    <Star key={s} className={`w-4 h-4 ${s <= Math.round(reviewData.stats.avg_rating) ? 'fill-amber-400 text-amber-400' : 'text-gray-200'}`} />
                  ))}
                </div>
                <div className="text-xs text-gray-500 mt-0.5">{reviewData.stats.total} reviews</div>
              </div>
            </div>
          )}

          {/* Reviews list */}
          <div className="space-y-4 mb-8">
            {reviewData.reviews.map(r => (
              <div key={r.id} className="card p-4">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-medium text-sm">{r.reviewer_name}</span>
                  {r.is_verified_purchase && (
                    <span className="flex items-center gap-1 text-xs text-green-600">
                      <CheckCircle className="w-3 h-3" /> Verified
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1 mb-2">
                  {[1,2,3,4,5].map(s => (
                    <Star key={s} className={`w-3 h-3 ${s <= r.rating ? 'fill-amber-400 text-amber-400' : 'text-gray-200'}`} />
                  ))}
                  <span className="text-xs text-gray-400 ml-1">{new Date(r.created_at).toLocaleDateString()}</span>
                </div>
                {r.title && <p className="font-medium text-sm mb-1">{r.title}</p>}
                {r.review && <p className="text-sm text-gray-600">{r.review}</p>}
              </div>
            ))}
          </div>

          {/* Write review */}
          {user && (
            <div className="card p-5">
              <h3 className="font-semibold mb-4">Write a Review</h3>
              <form onSubmit={handleReview} className="space-y-4">
                <div>
                  <label className="block text-sm text-gray-600 mb-1">Rating</label>
                  <div className="flex gap-1">
                    {[1,2,3,4,5].map(s => (
                      <button key={s} type="button" onClick={() => setReviewForm(f => ({ ...f, rating: s }))}>
                        <Star className={`w-7 h-7 cursor-pointer transition-colors ${s <= reviewForm.rating ? 'fill-amber-400 text-amber-400' : 'text-gray-200 hover:text-amber-200'}`} />
                      </button>
                    ))}
                  </div>
                </div>
                <input value={reviewForm.title} onChange={e => setReviewForm(f => ({ ...f, title: e.target.value }))} placeholder="Review title (optional)" className="input" />
                <textarea value={reviewForm.review} onChange={e => setReviewForm(f => ({ ...f, review: e.target.value }))} placeholder="Share your experience..." rows={3} className="input resize-none" />
                <button type="submit" disabled={submittingReview} className="btn-primary">
                  {submittingReview ? 'Submitting...' : 'Submit Review'}
                </button>
              </form>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
