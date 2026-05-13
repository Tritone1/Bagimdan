import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { ShoppingBag, Package, TrendingUp, Clock } from "lucide-react";
import StatsCard from "@/components/farmer/StatsCard";
import { Badge } from "@/components/ui/badge";
import { formatPrice } from "@/lib/utils";

const statusColors: Record<string, "default" | "success" | "warning" | "destructive"> = {
  PENDING: "warning",
  CONFIRMED: "default",
  SHIPPED: "default",
  DELIVERED: "success",
  CANCELLED: "destructive",
};

export default async function FarmerDashboardPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const [statsRes, recentOrders] = await Promise.all([
    fetch(`${process.env.NEXTAUTH_URL}/api/farmer/stats`, {
      headers: { Cookie: "" }, // handled by auth() in API route
      cache: "no-store",
    }).then((r) => r.json()).catch(() => null),
    prisma.order.findMany({
      where: { farm: { userId: session.user.id } },
      include: {
        buyer: { select: { name: true, email: true } },
        _count: { select: { items: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
  ]);

  // Fetch stats directly if API call failed
  const farm = await prisma.farm.findFirst({ where: { userId: session.user.id } });

  const stats = statsRes ?? {
    totalOrders: 0,
    totalRevenue: 0,
    totalProducts: 0,
    pendingOrders: 0,
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Dashboard</h1>
        {farm && <p className="text-sm text-muted-foreground mt-0.5">{farm.name}</p>}
        {!farm?.isApproved && (
          <div className="mt-3 rounded-lg bg-yellow-50 border border-yellow-200 px-4 py-3 text-sm text-yellow-800">
            Your farm is pending approval. Some features may be limited until approved.
          </div>
        )}
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatsCard
          title="Total Orders"
          value={stats.totalOrders}
          icon={<ShoppingBag className="size-5" />}
        />
        <StatsCard
          title="Total Revenue"
          value={formatPrice(stats.totalRevenue)}
          icon={<TrendingUp className="size-5" />}
        />
        <StatsCard
          title="Active Products"
          value={stats.totalProducts}
          icon={<Package className="size-5" />}
        />
        <StatsCard
          title="Pending Orders"
          value={stats.pendingOrders}
          subtitle="Requires confirmation"
          icon={<Clock className="size-5" />}
        />
      </div>

      {/* Recent orders */}
      <div>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-semibold">Recent Orders</h2>
          <Link href="/farmer/orders" className="text-sm text-primary hover:underline">View all</Link>
        </div>

        {recentOrders.length === 0 ? (
          <div className="rounded-xl border border-border p-8 text-center text-muted-foreground text-sm">
            No orders yet
          </div>
        ) : (
          <div className="rounded-xl border border-border divide-y divide-border overflow-hidden">
            {recentOrders.map((order) => (
              <Link
                key={order.id}
                href={`/farmer/orders`}
                className="flex items-center justify-between p-4 hover:bg-muted/50 transition-colors"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm">#{order.id.slice(-8).toUpperCase()}</span>
                    <Badge variant={statusColors[order.status]}>{order.status}</Badge>
                  </div>
                  <p className="text-sm text-muted-foreground mt-0.5">
                    {order.buyer.name} · {order._count.items} item{order._count.items !== 1 ? "s" : ""}
                  </p>
                </div>
                <span className="font-semibold text-sm">{formatPrice(order.total)}</span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
