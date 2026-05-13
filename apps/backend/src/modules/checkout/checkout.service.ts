import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '@/common/prisma/prisma.service';
import Stripe from 'stripe';

@Injectable()
export class CheckoutService {
  private stripe: Stripe;

  constructor(private prisma: PrismaService) {
    this.stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '', {
      apiVersion: '2025-04-30.basil' as any,
    });
  }

  async createCheckoutSession(userId: string, data: any) {
    const { items, shippingAddress } = data;

    // Validate items and get product details
    const cartItems = await this.prisma.cartItem.findMany({
      where: { productId: { in: items.map((i: any) => i.productId) } },
      include: { product: true },
    });

    if (cartItems.length === 0) {
      throw new BadRequestException('No items in cart');
    }

    // Create Stripe line items
    const lineItems = cartItems.map((item) => ({
      price_data: {
        currency: 'usd',
        product_data: {
          name: item.product.name,
          description: `${item.quantity} ${item.product.unit}`,
        },
        unit_amount: Math.round(item.product.price * 100),
      },
      quantity: item.quantity,
    }));

    const session = await this.stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: lineItems,
      mode: 'payment',
      success_url: `${process.env.FRONTEND_URL}/orders?success=true`,
      cancel_url: `${process.env.FRONTEND_URL}/checkout?cancelled=true`,
      metadata: {
        userId,
        shippingAddress,
        itemsJson: JSON.stringify(items),
      },
    });

    return { url: session.url };
  }

  async handleWebhook(signature: string, body: any) {
    let event;

    try {
      event = this.stripe.webhooks.constructEvent(
        body,
        signature,
        process.env.STRIPE_WEBHOOK_SECRET || '',
      );
    } catch (err) {
      throw new BadRequestException('Webhook signature verification failed');
    }

    if (event.type === 'checkout.session.completed') {
      const session = event.data.object as any;
      await this.createOrders(session);
    }

    return { received: true };
  }

  private async createOrders(session: any) {
    const { userId, shippingAddress, itemsJson } = session.metadata;
    const items = JSON.parse(itemsJson);

    // Group items by farm
    const itemsByFarm = new Map<string, any[]>();

    for (const item of items) {
      const product = await this.prisma.product.findUnique({
        where: { id: item.productId },
      });

      if (!product) continue;

      if (!itemsByFarm.has(product.farmId)) {
        itemsByFarm.set(product.farmId, []);
      }

      itemsByFarm.get(product.farmId)!.push({ ...item, product });
    }

    // Create order for each farm
    for (const [farmId, farmItems] of itemsByFarm.entries()) {
      const subtotal = farmItems.reduce(
        (sum: number, item: any) => sum + item.product.price * item.quantity,
        0,
      );

      await this.prisma.order.create({
        data: {
          buyerId: userId,
          farmId,
          subtotal,
          shippingCost: 0,
          total: subtotal,
          shippingAddress,
          status: 'PENDING',
          items: {
            create: farmItems.map((item: any) => ({
              productId: item.productId,
              quantity: item.quantity,
              priceAtPurchase: item.product.price,
            })),
          },
        },
      });

      // Decrement stock
      for (const item of farmItems) {
        await this.prisma.product.update({
          where: { id: item.productId },
          data: { stock: { decrement: item.quantity } },
        });
      }
    }
  }
}
