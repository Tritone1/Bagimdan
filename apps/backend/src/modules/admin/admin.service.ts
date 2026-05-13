import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/common/prisma/prisma.service';

@Injectable()
export class AdminService {
  constructor(private prisma: PrismaService) {}

  async getCategories() {
    return this.prisma.category.findMany({
      include: { _count: { select: { products: true } } },
    });
  }

  async createCategory(data: any) {
    return this.prisma.category.create({ data });
  }

  async updateCategory(id: string, data: any) {
    return this.prisma.category.update({ where: { id }, data });
  }

  async deleteCategory(id: string) {
    return this.prisma.category.delete({ where: { id } });
  }

  async getFarmers() {
    return this.prisma.user.findMany({
      where: { role: 'FARMER' },
      include: { farm: true },
    });
  }

  async approveFarmer(farmId: string, isApproved: boolean) {
    return this.prisma.farm.update({
      where: { id: farmId },
      data: { isApproved },
    });
  }
}
