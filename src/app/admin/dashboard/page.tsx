import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { Users, Package, ShoppingBag, Tag } from "lucide-react";
import StatsCard from "@/components/farmer/StatsCard";
import { Badge } from "@/components/ui/badge";
import { formatPrice } from "@/lib/utils";

export default async function AdminDashboardPage() {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== "ADMIN") redirect("/");

  const [userCount, farmerCount, productCount, orderCount, revenue, pendingFarmers, recentOrders] = await Promise.all([
    prisma.user.count({ where: { role: "BUYER" } }),
    prisma.user.count({ where: { role: "FARMER" } }),
    prisma.product.count({ where: { isActive: true } }),
    prisma.order.count(),
    prisma.order.aggregate({
      where: { status: { in: ["CONFIRMED", "SHIPPED", "DELIVERED"] } },
      _sum: { total: true },
    }),
    prisma.farm.count({ where: { isApproved: false } }),
    prisma.order.findMany({
      include: {
        buyer: { select: { name: true, email: true } },
        farm: { select: { name: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
  ]);

  const statusColors: Record<string, "default" | "success" | "warning" | "destructive"> = {
    PENDING: "warning",
    CONFIRMED: "default",
    SHIPPED: "default",
    DELIVERED: "success",
    CANCELLED: "destructive",
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Admin Dashboard</h1>

      {pendingFarmers > 0 && (
        <div className="rounded-lg bg-yellow-50 border border-yellow-200 px-4 py-3 text-sm text-yellow-800 flex items-center justify-between">
          <span>{pendingFarmers} farmer{pendingFarmers !== 1 ? "s" : ""} awaiting approval</span>
          <Link href="/admin/farmers" className="font-medium underline">Review →</Link>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatsCard title="Total Buyers" value={userCount} icon={<Users className="size-5" />} />
        <StatsCard title="Total Farmers" value={farmerCount} icon={<Users className="size-5" />} />
        <StatsCard title="Active Products" value={productCount} icon={<Package className="size-5" />} />
        <StatsCard title="Total Revenue" value={formatPrice(revenue._sum.total ?? 0)} icon={<ShoppingBag className="size-5" />} />
      </div>

      <div>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-semibold">Recent Orders</h2>
        </div>
        <div className="rounded-xl border border-border overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-muted/50">
              <tr>
                <th className="text-left px-4 py-3 font-medium">Order</th>
                <th className="text-left px-4 py-3 font-medium hidden sm:table-cell">Buyer</th>
                <th className="text-left px-4 py-3 font-medium hidden md:table-cell">Farm</th>
                <th className="text-left px-4 py-3 font-medium">Status</th>
                <th className="text-right px-4 py-3 font-medium">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {recentOrders.map((order) => (
                <tr key={order.id} className="hover:bg-muted/30">
                  <td className="px-4 py-3 font-mono text-xs text-muted-foreground">#{order.id.slice(-8).toUpperCase()}</td>
                  <td className="px-4 py-3 hidden sm:table-cell">{order.buyer.name ?? order.buyer.email}</td>
                  <td className="px-4 py-3 hidden md:table-cell text-muted-foreground">{order.farm.name}</td>
                  <td className="px-4 py-3"><Badge variant={statusColors[order.status]}>{order.status}</Badge></td>
                  <td className="px-4 py-3 text-right font-medium">{formatPrice(order.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
