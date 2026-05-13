import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { formatPrice } from "@/lib/utils";

const statusColors: Record<string, "default" | "success" | "warning" | "destructive"> = {
  PENDING: "warning",
  CONFIRMED: "default",
  SHIPPED: "default",
  DELIVERED: "success",
  CANCELLED: "destructive",
};

export default async function OrdersPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login?callbackUrl=/orders");

  const orders = await prisma.order.findMany({
    where: { buyerId: session.user.id },
    include: {
      items: {
        include: { product: { select: { id: true, name: true, images: true, unit: true } } },
        take: 2,
      },
      _count: { select: { items: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-8">
      <h1 className="mb-6 text-3xl font-bold">My Orders</h1>

      {orders.length === 0 ? (
        <div className="text-center py-20">
          <p className="text-muted-foreground mb-4">No orders yet</p>
          <Link href="/marketplace" className="text-primary hover:underline text-sm font-medium">
            Start shopping →
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <Link
              key={order.id}
              href={`/orders/${order.id}`}
              className="block rounded-xl border border-border p-5 hover:shadow-sm transition-shadow"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-sm text-muted-foreground">#{order.id.slice(-8).toUpperCase()}</span>
                    <Badge variant={statusColors[order.status]}>{order.status}</Badge>
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {new Date(order.createdAt).toLocaleDateString("en-US", { dateStyle: "medium" })}
                    {" · "}{order._count.items} item{order._count.items !== 1 ? "s" : ""}
                  </p>
                  <div className="mt-2 flex gap-2 flex-wrap">
                    {order.items.map((item) => (
                      <span key={item.id} className="text-sm text-muted-foreground">
                        {item.product.name} ×{item.quantity}
                      </span>
                    ))}
                    {order._count.items > 2 && (
                      <span className="text-sm text-muted-foreground">
                        +{order._count.items - 2} more
                      </span>
                    )}
                  </div>
                </div>
                <span className="font-bold text-lg text-primary shrink-0">{formatPrice(order.total)}</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
