import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { stripe } from "@/lib/stripe";
import { z } from "zod";

const schema = z.object({
  items: z.array(z.object({ productId: z.string(), quantity: z.number().int().positive() })),
  shippingAddress: z.string().min(5),
});

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.errors[0].message }, { status: 400 });
    }

    const { items, shippingAddress } = parsed.data;

    // Fetch products
    const products = await prisma.product.findMany({
      where: { id: { in: items.map((i) => i.productId) }, isActive: true },
      include: { farm: true },
    });

    if (products.length !== items.length) {
      return NextResponse.json({ error: "Some products are unavailable" }, { status: 400 });
    }

    // Validate stock and group by farm
    const farmGroups = new Map<string, { farmId: string; items: typeof items; subtotal: number }>();

    for (const item of items) {
      const product = products.find((p) => p.id === item.productId)!;
      if (product.stock < item.quantity) {
        return NextResponse.json({ error: `Insufficient stock for ${product.name}` }, { status: 400 });
      }

      const farmId = product.farmId;
      if (!farmGroups.has(farmId)) {
        farmGroups.set(farmId, { farmId, items: [], subtotal: 0 });
      }
      const group = farmGroups.get(farmId)!;
      group.items.push(item);
      group.subtotal += product.price * item.quantity;
    }

    // Build Stripe line items
    const lineItems = items.map((item) => {
      const product = products.find((p) => p.id === item.productId)!;
      return {
        price_data: {
          currency: "usd",
          product_data: {
            name: product.name,
            images: product.images.slice(0, 1),
          },
          unit_amount: Math.round(product.price * 100),
        },
        quantity: item.quantity,
      };
    });

    const total = lineItems.reduce((sum, li) => sum + li.price_data.unit_amount * li.quantity, 0) / 100;

    // Create Stripe checkout session
    const checkoutSession = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      line_items: lineItems,
      mode: "payment",
      success_url: `${process.env.NEXTAUTH_URL}/orders?success=true`,
      cancel_url: `${process.env.NEXTAUTH_URL}/checkout?cancelled=true`,
      metadata: {
        userId: session.user.id,
        shippingAddress,
        itemsJson: JSON.stringify(items),
      },
    });

    return NextResponse.json({ url: checkoutSession.url });
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
