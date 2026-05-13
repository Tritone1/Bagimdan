import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const schema = z.object({
  name: z.string().min(2),
  description: z.string().min(10),
  price: z.number().positive(),
  unit: z.string().min(1),
  stock: z.number().int().nonnegative(),
  categoryId: z.string(),
  images: z.array(z.string()).default([]),
  isActive: z.boolean().default(true),
});

export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id || session.user.role !== "FARMER") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const farm = await prisma.farm.findUnique({ where: { userId: session.user.id } });
    if (!farm) return NextResponse.json({ error: "Farm not found" }, { status: 404 });

    const products = await prisma.product.findMany({
      where: { farmId: farm.id },
      include: { category: { select: { id: true, name: true, slug: true } }, _count: { select: { reviews: true, orderItems: true } } },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(products);
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id || session.user.role !== "FARMER") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const farm = await prisma.farm.findUnique({ where: { userId: session.user.id } });
    if (!farm) return NextResponse.json({ error: "Farm not found" }, { status: 404 });
    if (!farm.isApproved) return NextResponse.json({ error: "Farm not approved yet" }, { status: 403 });

    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.errors[0].message }, { status: 400 });
    }

    const product = await prisma.product.create({
      data: { ...parsed.data, farmId: farm.id },
    });

    return NextResponse.json(product, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
