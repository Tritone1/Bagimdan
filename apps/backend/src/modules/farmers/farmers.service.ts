import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/common/prisma/prisma.service';

@Injectable()
export class FarmersService {
  constructor(private prisma: PrismaService) {}

  async getFarmProfile(userId: string) {
    return this.prisma.farm.findFirst({
      where: { userId },
    });
  }

  async updateFarm(userId: string, data: any) {
    const farm = await this.prisma.farm.findFirst({
      where: { userId },
    });

    if (!farm) {
      return this.prisma.farm.create({
        data: {
          userId,
          ...data,
        },
      });
    }

    return this.prisma.farm.update({
      where: { id: farm.id },
      data,
    });
  }

  async getFarmerProducts(userId: string) {
    const farm = await this.prisma.farm.findFirst({
      where: { userId },
    });

    if (!farm) return [];

    return this.prisma.product.findMany({
      where: { farmId: farm.id },
      include: { category: true, _count: { select: { cartItems: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getFarmerOrders(userId: string) {
    const farm = await this.prisma.farm.findFirst({
      where: { userId },
    });

    if (!farm) return [];

    return this.prisma.order.findMany({
      where: { farmId: farm.id },
      include: {
        buyer: true,
        items: { include: { product: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getFarmerStats(userId: string) {
    const farm = await this.prisma.farm.findFirst({
      where: { userId },
    });

    if (!farm) {
      return {
        totalOrders: 0,
        totalRevenue: 0,
        totalProducts: 0,
        pendingOrders: 0,
      };
    }

    const [totalOrders, revenue, totalProducts, pendingOrders] =
      await Promise.all([
        this.prisma.order.count({ where: { farmId: farm.id } }),
        this.prisma.order.aggregate({
          where: {
            farmId: farm.id,
            status: { in: ['CONFIRMED', 'SHIPPED', 'DELIVERED'] },
          },
          _sum: { total: true },
        }),
        this.prisma.product.count({
          where: { farmId: farm.id, isActive: true },
        }),
        this.prisma.order.count({
          where: { farmId: farm.id, status: 'PENDING' },
        }),
      ]);

    return {
      totalOrders,
      totalRevenue: revenue._sum.total || 0,
      totalProducts,
      pendingOrders,
    };
  }

  async createProduct(userId: string, data: any) {
    const farm = await this.prisma.farm.findFirst({
      where: { userId },
    });

    if (!farm) throw new Error('Farm not found');

    return this.prisma.product.create({
      data: {
        farmId: farm.id,
        ...data,
      },
    });
  }

  async updateProduct(productId: string, userId: string, data: any) {
    const product = await this.prisma.product.findFirst({
      where: {
        id: productId,
        farm: { userId },
      },
    });

    if (!product) throw new Error('Product not found or unauthorized');

    return this.prisma.product.update({
      where: { id: productId },
      data,
    });
  }

  async deleteProduct(productId: string, userId: string) {
    const product = await this.prisma.product.findFirst({
      where: {
        id: productId,
        farm: { userId },
      },
    });

    if (!product) throw new Error('Product not found or unauthorized');

    return this.prisma.product.delete({
      where: { id: productId },
    });
  }

  async updateOrderStatus(orderId: string, userId: string, status: string) {
    const order = await this.prisma.order.findFirst({
      where: {
        id: orderId,
        farm: { userId },
      },
    });

    if (!order) throw new Error('Order not found or unauthorized');

    const data: any = { status };
    if (status === 'DELIVERED') {
      data.deliveredAt = new Date();
    }

    return this.prisma.order.update({
      where: { id: orderId },
      data,
    });
  }
}
