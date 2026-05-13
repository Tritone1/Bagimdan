"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useParams, useRouter } from "next/navigation";
import { Star, ShoppingCart, MapPin, Package, ArrowLeft, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useCart } from "@/hooks/useCart";
import { formatPrice } from "@/lib/utils";

interface Review {
  id: string;
  rating: number;
  comment?: string;
  createdAt: string;
  user: { id: string; name?: string | null };
}

interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  unit: string;
  stock: number;
  images: string[];
  isActive: boolean;
  averageRating: number;
  farm: { id: string; name: string; location: string; imageUrl?: string | null };
  category: { id: string; name: string; slug: string };
  reviews: Review[];
  _count: { reviews: number };
}

export default function ProductDetailPage() {
  const { id } = useParams() as { id: string };
  const router = useRouter();
  const addItem = useCart((s) => s.addItem);

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [qty, setQty] = useState(1);
  const [activeImage, setActiveImage] = useState(0);

  useEffect(() => {
    fetch(`/api/products/${id}`)
      .then((r) => r.json())
      .then((data) => { setProduct(data); setLoading(false); })
      .catch(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="size-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4">
        <h2 className="text-xl font-semibold">Product not found</h2>
        <Button onClick={() => router.push("/marketplace")}>Back to marketplace</Button>
      </div>
    );
  }

  const handleAddToCart = () => {
    addItem({
      productId: product.id,
      name: product.name,
      price: product.price,
      unit: product.unit,
      image: product.images[0] ?? "",
      farmName: product.farm.name,
      quantity: qty,
      stock: product.stock,
    });
  };

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8">
      <button
        onClick={() => router.back()}
        className="mb-6 flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" /> Back
      </button>

      <div className="grid gap-10 lg:grid-cols-2">
        {/* Images */}
        <div className="space-y-3">
          <div className="relative aspect-square overflow-hidden rounded-xl border border-border bg-muted">
            {product.images[activeImage] ? (
              <Image
                src={product.images[activeImage]}
                alt={product.name}
                fill
                className="object-cover"
                sizes="(max-width: 1024px) 100vw, 50vw"
                priority
              />
            ) : (
              <div className="flex h-full items-center justify-center text-6xl">🌿</div>
            )}
          </div>
          {product.images.length > 1 && (
            <div className="flex gap-2">
              {product.images.map((img, i) => (
                <button
                  key={i}
                  onClick={() => setActiveImage(i)}
                  className={`relative size-16 overflow-hidden rounded-lg border-2 ${i === activeImage ? "border-primary" : "border-border"}`}
                >
                  <Image src={img} alt="" fill className="object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Details */}
        <div className="space-y-5">
          <div>
            <Badge>{product.category.name}</Badge>
            <h1 className="mt-2 text-3xl font-bold">{product.name}</h1>
            <div className="mt-2 flex items-center gap-3">
              <div className="flex items-center gap-1 text-yellow-600">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star key={i} className={`size-4 ${i < Math.round(product.averageRating) ? "fill-yellow-400 stroke-yellow-400" : "stroke-muted-foreground"}`} />
                ))}
                <span className="ml-1 text-sm font-medium">{product.averageRating.toFixed(1)}</span>
              </div>
              <span className="text-sm text-muted-foreground">({product._count.reviews} reviews)</span>
            </div>
          </div>

          <p className="text-muted-foreground">{product.description}</p>

          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <MapPin className="size-4" />
            <span>{product.farm.name} · {product.farm.location}</span>
          </div>

          <div className="flex items-center gap-2 text-sm">
            <Package className="size-4 text-muted-foreground" />
            <span className={product.stock > 0 ? "text-green-600" : "text-destructive"}>
              {product.stock > 0 ? `${product.stock} ${product.unit}(s) available` : "Out of stock"}
            </span>
          </div>

          <div className="rounded-xl border border-border p-5 space-y-4">
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-bold text-primary">{formatPrice(product.price)}</span>
              <span className="text-muted-foreground">/ {product.unit}</span>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex items-center rounded-lg border border-border">
                <button
                  className="px-3 py-1.5 text-lg font-medium hover:bg-muted"
                  onClick={() => setQty(Math.max(1, qty - 1))}
                >−</button>
                <span className="w-10 text-center text-sm font-medium">{qty}</span>
                <button
                  className="px-3 py-1.5 text-lg font-medium hover:bg-muted"
                  onClick={() => setQty(Math.min(product.stock, qty + 1))}
                  disabled={qty >= product.stock}
                >+</button>
              </div>
              <Button
                className="flex-1 gap-2"
                onClick={handleAddToCart}
                disabled={product.stock === 0}
              >
                <ShoppingCart className="size-4" />
                Add to cart · {formatPrice(product.price * qty)}
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Reviews */}
      <section className="mt-12">
        <h2 className="text-xl font-bold mb-4">Reviews ({product._count.reviews})</h2>
        {product.reviews.length === 0 ? (
          <p className="text-muted-foreground">No reviews yet. Be the first!</p>
        ) : (
          <div className="space-y-4">
            {product.reviews.map((review) => (
              <div key={review.id} className="rounded-xl border border-border p-4">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-sm">{review.user.name ?? "Anonymous"}</span>
                  <div className="flex items-center gap-0.5">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star key={i} className={`size-3.5 ${i < review.rating ? "fill-yellow-400 stroke-yellow-400" : "stroke-muted-foreground"}`} />
                    ))}
                  </div>
                </div>
                {review.comment && <p className="mt-2 text-sm text-muted-foreground">{review.comment}</p>}
                <p className="mt-1 text-xs text-muted-foreground">{new Date(review.createdAt).toLocaleDateString()}</p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
