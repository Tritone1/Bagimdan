import { NextRequest, NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import { prisma } from "@/lib/prisma";
import Stripe from "stripe";

export async function POST(req: NextRequest) {
  const body = await req.text();
  const sig = req.headers.get("stripe-signature");

  if (!sig || !process.env.STRIPE_WEBHOOK_SECRET) {
    return NextResponse.json({ error: "Missing signature" }, { status: 400 });
  }

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, sig, process.env.STRIPE_WEBHOOK_SECRET);
  } catch {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.CheckoutSession;
    const { userId, shippingAddress, itemsJson } = session.metadata ?? {};

    if (!userId || !shippingAddress || !itemsJson) {
      return NextResponse.json({ error: "Missing metadata" }, { status: 400 });
    }

    const items: { productId: string; quantity: number }[] = JSON.parse(itemsJson);

    const products = await prisma.product.findMany({
      where: { id: { in: items.map((i) => i.productId) } },
    });

    // Group by farm
    const farmGroups = new Map<string, { items: typeof items; subtotal: number }>();
    for (const item of items) {
      const product = products.find((p) => p.id === item.productId)!;
      const farmId = product.farmId;
      if (!farmGroups.has(farmId)) farmGroups.set(farmId, { items: [], subtotal: 0 });
      const group = farmGroups.get(farmId)!;
      group.items.push(item);
      group.subtotal += product.price * item.quantity;
    }

    // Create orders per farm and update stock
    for (const [farmId, group] of farmGroups) {
      await prisma.order.create({
        data: {
          buyerId: userId,
          farmId,
          status: "CONFIRMED",
          subtotal: group.subtotal,
          total: group.subtotal,
          shippingAddress,
          items: {
            create: group.items.map((item) => {
              const product = products.find((p) => p.id === item.productId)!;
              return {
                productId: item.productId,
                quantity: item.quantity,
                priceAtPurchase: product.price,
              };
            }),
          },
        },
      });

      // Decrement stock
      for (const item of group.items) {
        await prisma.product.update({
          where: { id: item.productId },
          data: { stock: { decrement: item.quantity } },
        });
      }
    }
  }

  return NextResponse.json({ received: true });
}
