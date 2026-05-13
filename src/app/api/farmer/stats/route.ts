import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id || session.user.role !== "FARMER") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const farm = await prisma.farm.findUnique({ where: { userId: session.user.id } });
    if (!farm) return NextResponse.json({ error: "Farm not found" }, { status: 404 });

    const [totalOrders, revenue, totalProducts, pendingOrders] = await Promise.all([
      prisma.order.count({ where: { farmId: farm.id } }),
      prisma.order.aggregate({
        where: { farmId: farm.id, status: { in: ["CONFIRMED", "SHIPPED", "DELIVERED"] } },
        _sum: { total: true },
      }),
      prisma.product.count({ where: { farmId: farm.id, isActive: true } }),
      prisma.order.count({ where: { farmId: farm.id, status: "PENDING" } }),
    ]);

    // Revenue by month (last 6 months)
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const recentOrders = await prisma.order.findMany({
      where: { farmId: farm.id, createdAt: { gte: sixMonthsAgo } },
      select: { total: true, createdAt: true },
    });

    return NextResponse.json({
      totalOrders,
      totalRevenue: revenue._sum.total ?? 0,
      totalProducts,
      pendingOrders,
      recentOrders,
    });
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
