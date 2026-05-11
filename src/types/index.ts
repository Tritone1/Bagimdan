import { Role } from "@prisma/client";

// Extend NextAuth types to include role and id
declare module "next-auth" {
  interface User {
    role: Role;
  }
  interface Session {
    user: {
      id: string;
      role: Role;
      name?: string | null;
      email?: string | null;
      image?: string | null;
    };
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    role: Role;
  }
}

export type { Role };

export interface ProductWithFarm {
  id: string;
  name: string;
  description: string;
  price: number;
  unit: string;
  stock: number;
  images: string[];
  isActive: boolean;
  farm: {
    id: string;
    name: string;
    location: string;
    imageUrl: string | null;
    isApproved: boolean;
  };
  category: {
    id: string;
    name: string;
    slug: string;
  };
  _count: {
    reviews: number;
  };
  averageRating?: number;
}

export interface CartItem {
  productId: string;
  name: string;
  price: number;
  unit: string;
  image: string;
  farmName: string;
  quantity: number;
  stock: number;
}
