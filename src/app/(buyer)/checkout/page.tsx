"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useCart } from "@/hooks/useCart";
import { formatPrice } from "@/lib/utils";

const schema = z.object({
  address: z.string().min(5, "Please enter a valid address"),
  city: z.string().min(2, "City is required"),
  state: z.string().min(2, "State is required"),
  zip: z.string().min(3, "ZIP code is required"),
  notes: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

export default function CheckoutPage() {
  const router = useRouter();
  const { items, totalPrice } = useCart();
  const [error, setError] = useState<string | null>(null);

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  if (items.length === 0) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 text-center px-4">
        <ShoppingBag className="size-16 text-muted-foreground/30" />
        <h2 className="text-2xl font-bold">Your cart is empty</h2>
        <Link href="/marketplace"><Button>Browse marketplace</Button></Link>
      </div>
    );
  }

  const onSubmit = async (data: FormData) => {
    setError(null);
    const shippingAddress = `${data.address}, ${data.city}, ${data.state} ${data.zip}`;

    const res = await fetch("/api/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
        shippingAddress,
      }),
    });

    const json = await res.json();

    if (!res.ok) {
      setError(json.error ?? "Checkout failed. Please try again.");
      return;
    }

    // Redirect to Stripe
    window.location.href = json.url;
  };

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-8">
      <h1 className="mb-6 text-3xl font-bold">Checkout</h1>

      <div className="grid gap-8 lg:grid-cols-5">
        {/* Form */}
        <div className="lg:col-span-3">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            {error && (
              <div className="rounded-lg bg-destructive/10 px-4 py-3 text-sm text-destructive border border-destructive/20">
                {error}
              </div>
            )}

            <div>
              <h2 className="mb-4 font-semibold text-lg">Shipping Address</h2>
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Street Address</label>
                  <Input placeholder="123 Main St" error={errors.address?.message} {...register("address")} />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium">City</label>
                    <Input placeholder="City" error={errors.city?.message} {...register("city")} />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium">State</label>
                    <Input placeholder="State" error={errors.state?.message} {...register("state")} />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">ZIP / Postal Code</label>
                  <Input placeholder="12345" error={errors.zip?.message} {...register("zip")} />
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Delivery Notes (optional)</label>
                  <Textarea placeholder="Any special delivery instructions..." {...register("notes")} />
                </div>
              </div>
            </div>

            <Button type="submit" className="w-full" size="lg" disabled={isSubmitting}>
              {isSubmitting ? (
                <><Loader2 className="size-4 animate-spin mr-2" /> Processing...</>
              ) : (
                `Pay ${formatPrice(totalPrice())}`
              )}
            </Button>
            <p className="text-center text-xs text-muted-foreground">
              You&apos;ll be redirected to Stripe for secure payment
            </p>
          </form>
        </div>

        {/* Order summary */}
        <div className="lg:col-span-2">
          <div className="sticky top-20 rounded-xl border border-border p-5 space-y-4">
            <h2 className="font-semibold">Your order ({items.length} items)</h2>
            <div className="space-y-3">
              {items.map((item) => (
                <div key={item.productId} className="flex gap-3">
                  <div className="relative size-12 shrink-0 overflow-hidden rounded-lg bg-muted">
                    {item.image && <Image src={item.image} alt={item.name} fill className="object-cover" />}
                  </div>
                  <div className="flex flex-1 flex-col min-w-0">
                    <span className="text-sm font-medium line-clamp-1">{item.name}</span>
                    <span className="text-xs text-muted-foreground">×{item.quantity} {item.unit}</span>
                  </div>
                  <span className="text-sm font-medium shrink-0">{formatPrice(item.price * item.quantity)}</span>
                </div>
              ))}
            </div>
            <div className="border-t border-border pt-3 flex justify-between font-bold">
              <span>Total</span>
              <span className="text-primary">{formatPrice(totalPrice())}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
