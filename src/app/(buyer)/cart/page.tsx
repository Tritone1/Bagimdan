"use client";

import Image from "next/image";
import Link from "next/link";
import { Trash2, ShoppingBag, Plus, Minus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCart } from "@/hooks/useCart";
import { formatPrice } from "@/lib/utils";

export default function CartPage() {
  const { items, removeItem, updateQuantity, totalPrice, clearCart } = useCart();

  if (items.length === 0) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 text-center px-4">
        <ShoppingBag className="size-16 text-muted-foreground/30" />
        <h2 className="text-2xl font-bold">Your cart is empty</h2>
        <p className="text-muted-foreground">Add some fresh products from local farmers</p>
        <Link href="/marketplace">
          <Button>Browse marketplace</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-8">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-3xl font-bold">Shopping Cart</h1>
        <button onClick={clearCart} className="text-sm text-muted-foreground hover:text-destructive transition-colors">
          Clear cart
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Items */}
        <div className="lg:col-span-2 space-y-4">
          {items.map((item) => (
            <div key={item.productId} className="flex gap-4 rounded-xl border border-border p-4">
              <div className="relative size-20 shrink-0 overflow-hidden rounded-lg bg-muted">
                {item.image ? (
                  <Image src={item.image} alt={item.name} fill className="object-cover" />
                ) : (
                  <div className="flex h-full items-center justify-center text-2xl">🌿</div>
                )}
              </div>

              <div className="flex flex-1 flex-col gap-1 min-w-0">
                <Link href={`/product/${item.productId}`} className="font-semibold hover:underline line-clamp-1">
                  {item.name}
                </Link>
                <p className="text-sm text-muted-foreground">{item.farmName}</p>
                <p className="text-sm font-medium text-primary">{formatPrice(item.price)} / {item.unit}</p>
              </div>

              <div className="flex flex-col items-end gap-2 shrink-0">
                <button
                  onClick={() => removeItem(item.productId)}
                  className="text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="size-4" />
                </button>

                <div className="flex items-center rounded-lg border border-border">
                  <button
                    className="px-2 py-1 hover:bg-muted"
                    onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                  >
                    <Minus className="size-3" />
                  </button>
                  <span className="w-8 text-center text-sm">{item.quantity}</span>
                  <button
                    className="px-2 py-1 hover:bg-muted"
                    onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                    disabled={item.quantity >= item.stock}
                  >
                    <Plus className="size-3" />
                  </button>
                </div>

                <span className="text-sm font-bold">{formatPrice(item.price * item.quantity)}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Summary */}
        <div>
          <div className="sticky top-20 rounded-xl border border-border p-5 space-y-4">
            <h2 className="font-bold text-lg">Order Summary</h2>

            <div className="space-y-2 text-sm">
              {items.map((item) => (
                <div key={item.productId} className="flex justify-between">
                  <span className="text-muted-foreground line-clamp-1 mr-2">{item.name} ×{item.quantity}</span>
                  <span className="shrink-0">{formatPrice(item.price * item.quantity)}</span>
                </div>
              ))}
            </div>

            <div className="border-t border-border pt-3 flex justify-between font-bold text-lg">
              <span>Total</span>
              <span className="text-primary">{formatPrice(totalPrice())}</span>
            </div>

            <Link href="/checkout" className="block">
              <Button className="w-full">Proceed to checkout</Button>
            </Link>

            <Link href="/marketplace" className="block text-center text-sm text-muted-foreground hover:text-foreground">
              Continue shopping
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
