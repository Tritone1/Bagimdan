import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id || session.user.role !== "FARMER") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const farm = await prisma.farm.findUnique({ where: { userId: session.user.id } });
    if (!farm) return NextResponse.json({ error: "Farm not found" }, { status: 404 });

    const orders = await prisma.order.findMany({
      where: { farmId: farm.id },
      include: {
        buyer: { select: { id: true, name: true, email: true } },
        items: { include: { product: { select: { id: true, name: true, images: true, unit: true } } } },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(orders);
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
