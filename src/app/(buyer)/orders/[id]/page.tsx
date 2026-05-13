import { auth } from "@/lib/auth";
import { redirect, notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, MapPin, Package } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatPrice } from "@/lib/utils";

const statusColors: Record<string, "default" | "success" | "warning" | "destructive"> = {
  PENDING: "warning",
  CONFIRMED: "default",
  SHIPPED: "default",
  DELIVERED: "success",
  CANCELLED: "destructive",
};

const statusSteps = ["PENDING", "CONFIRMED", "SHIPPED", "DELIVERED"] as const;

export default async function OrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const order = await prisma.order.findFirst({
    where: { id, buyerId: session.user.id },
    include: {
      items: { include: { product: { select: { id: true, name: true, images: true, unit: true } } } },
      farm: { select: { id: true, name: true, location: true } },
    },
  });

  if (!order) notFound();

  const currentStep = statusSteps.indexOf(order.status as (typeof statusSteps)[number]);

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 py-8">
      <Link href="/orders" className="mb-6 flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> All orders
      </Link>

      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Order #{order.id.slice(-8).toUpperCase()}</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Placed {new Date(order.createdAt).toLocaleDateString("en-US", { dateStyle: "long" })}
          </p>
        </div>
        <Badge variant={statusColors[order.status]} className="text-sm px-3 py-1">{order.status}</Badge>
      </div>

      {/* Progress tracker */}
      {order.status !== "CANCELLED" && (
        <div className="mb-8 flex items-center gap-0">
          {statusSteps.map((step, i) => (
            <div key={step} className="flex items-center flex-1 last:flex-none">
              <div className={`flex flex-col items-center gap-1 flex-1`}>
                <div className={`size-8 rounded-full border-2 flex items-center justify-center text-xs font-bold ${
                  i <= currentStep ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground"
                }`}>{i + 1}</div>
                <span className="text-xs text-muted-foreground hidden sm:block">{step}</span>
              </div>
              {i < statusSteps.length - 1 && (
                <div className={`h-0.5 flex-1 ${i < currentStep ? "bg-primary" : "bg-border"}`} />
              )}
            </div>
          ))}
        </div>
      )}

      {/* Farm info */}
      <div className="mb-6 rounded-xl border border-border p-4 flex items-center gap-3">
        <Package className="size-5 text-muted-foreground shrink-0" />
        <div>
          <p className="font-medium">{order.farm.name}</p>
          <p className="text-sm text-muted-foreground flex items-center gap-1">
            <MapPin className="size-3" />{order.farm.location}
          </p>
        </div>
      </div>

      {/* Items */}
      <div className="rounded-xl border border-border divide-y divide-border mb-6">
        {order.items.map((item) => (
          <div key={item.id} className="flex gap-4 p-4">
            <div className="relative size-16 shrink-0 overflow-hidden rounded-lg bg-muted">
              {item.product.images[0] && (
                <Image src={item.product.images[0]} alt={item.product.name} fill className="object-cover" />
              )}
            </div>
            <div className="flex flex-1 flex-col justify-center min-w-0">
              <Link href={`/product/${item.product.id}`} className="font-medium hover:underline line-clamp-1">
                {item.product.name}
              </Link>
              <p className="text-sm text-muted-foreground">
                {item.quantity} {item.product.unit} × {formatPrice(item.priceAtPurchase)}
              </p>
            </div>
            <span className="font-semibold text-sm shrink-0">
              {formatPrice(item.priceAtPurchase * item.quantity)}
            </span>
          </div>
        ))}
      </div>

      {/* Summary */}
      <div className="rounded-xl border border-border p-5 space-y-3">
        <h3 className="font-semibold">Order Summary</h3>
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Subtotal</span>
          <span>{formatPrice(order.subtotal)}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Shipping</span>
          <span>{order.shippingCost > 0 ? formatPrice(order.shippingCost) : "Free"}</span>
        </div>
        <div className="border-t border-border pt-3 flex justify-between font-bold">
          <span>Total</span>
          <span className="text-primary">{formatPrice(order.total)}</span>
        </div>
        <div className="pt-1 text-sm text-muted-foreground">
          <p className="font-medium text-foreground">Shipping to:</p>
          <p>{order.shippingAddress}</p>
        </div>
      </div>
    </div>
  );
}
