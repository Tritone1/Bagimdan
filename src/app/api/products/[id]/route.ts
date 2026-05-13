import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { z } from "zod";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const product = await prisma.product.findUnique({
      where: { id },
      include: {
        farm: { select: { id: true, name: true, location: true, imageUrl: true, isApproved: true, userId: true } },
        category: { select: { id: true, name: true, slug: true } },
        reviews: {
          include: { user: { select: { id: true, name: true } } },
          orderBy: { createdAt: "desc" },
        },
        _count: { select: { reviews: true } },
      },
    });

    if (!product) return NextResponse.json({ error: "Product not found" }, { status: 404 });

    const avg = await prisma.review.aggregate({
      where: { productId: id },
      _avg: { rating: true },
    });

    return NextResponse.json({ ...product, averageRating: avg._avg.rating ?? 0 });
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

const reviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().optional(),
});

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await params;
    const body = await req.json();
    const parsed = reviewSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.errors[0].message }, { status: 400 });
    }

    const review = await prisma.review.upsert({
      where: { productId_userId: { productId: id, userId: session.user.id } },
      update: { rating: parsed.data.rating, comment: parsed.data.comment },
      create: {
        productId: id,
        userId: session.user.id,
        rating: parsed.data.rating,
        comment: parsed.data.comment,
      },
    });

    return NextResponse.json(review);
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
