import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/common/prisma/prisma.service';

@Injectable()
export class OrdersService {
  constructor(private prisma: PrismaService) {}

  async findUserOrders(userId: string) {
    return this.prisma.order.findMany({
      where: { buyerId: userId },
      include: {
        items: { include: { product: true } },
        farm: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOrder(id: string, userId: string) {
    return this.prisma.order.findFirst({
      where: { id, buyerId: userId },
      include: {
        items: { include: { product: true } },
        farm: true,
      },
    });
  }
}
