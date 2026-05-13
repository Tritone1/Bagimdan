"use client";

import Image from "next/image";
import Link from "next/link";
import { ShoppingCart, Star, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useCart } from "@/hooks/useCart";
import { formatPrice } from "@/lib/utils";
import type { ProductWithFarm } from "@/types";

interface ProductCardProps {
  product: ProductWithFarm;
}

export default function ProductCard({ product }: ProductCardProps) {
  const addItem = useCart((s) => s.addItem);

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    addItem({
      productId: product.id,
      name: product.name,
      price: product.price,
      unit: product.unit,
      image: product.images[0] ?? "/placeholder-product.jpg",
      farmName: product.farm.name,
      quantity: 1,
      stock: product.stock,
    });
  };

  return (
    <Link href={`/product/${product.id}`} className="group block">
      <div className="overflow-hidden rounded-xl border border-border bg-card transition-shadow hover:shadow-md">
        {/* Image */}
        <div className="relative h-44 w-full overflow-hidden bg-muted">
          {product.images[0] ? (
            <Image
              src={product.images[0]}
              alt={product.name}
              fill
              className="object-cover transition-transform duration-300 group-hover:scale-105"
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-4xl">🌿</div>
          )}
          <Badge className="absolute top-2 left-2">{product.category.name}</Badge>
          {product.stock < 10 && product.stock > 0 && (
            <Badge variant="warning" className="absolute top-2 right-2">Low stock</Badge>
          )}
          {product.stock === 0 && (
            <Badge variant="destructive" className="absolute top-2 right-2">Out of stock</Badge>
          )}
        </div>

        {/* Content */}
        <div className="p-4">
          <h3 className="font-semibold text-foreground line-clamp-1">{product.name}</h3>
          <p className="mt-0.5 text-xs text-muted-foreground line-clamp-2">{product.description}</p>

          {/* Farm info */}
          <div className="mt-2 flex items-center gap-1 text-xs text-muted-foreground">
            <MapPin className="size-3" />
            <span className="line-clamp-1">{product.farm.name} · {product.farm.location}</span>
          </div>

          {/* Rating */}
          {product.averageRating !== undefined && (
            <div className="mt-1 flex items-center gap-1 text-xs text-yellow-600">
              <Star className="size-3 fill-yellow-400 stroke-yellow-400" />
              <span>{product.averageRating.toFixed(1)}</span>
              <span className="text-muted-foreground">({product._count.reviews})</span>
            </div>
          )}

          {/* Price + Add */}
          <div className="mt-3 flex items-center justify-between gap-2">
            <div>
              <span className="text-lg font-bold text-primary">{formatPrice(product.price)}</span>
              <span className="ml-1 text-xs text-muted-foreground">/ {product.unit}</span>
            </div>
            <Button
              size="sm"
              className="gap-1.5 shrink-0"
              disabled={product.stock === 0}
              onClick={handleAddToCart}
            >
              <ShoppingCart className="size-3.5" />
              Add
            </Button>
          </div>
        </div>
      </div>
    </Link>
  );
}
