export type UserRole = 'buyer' | 'farmer' | 'admin';

export type User = {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  role: UserRole;
  phone?: string | null;
  farm_name?: string | null;
  farm_location?: string | null;
  farm_description?: string | null;
  farm_verified?: boolean;
};

export type Category = {
  id: string;
  name: string;
  slug: string;
  product_count?: string | number;
};

export type ProductImage = {
  id: string;
  image_url: string;
  is_primary?: boolean;
};

export type Product = {
  id: string;
  product_id?: string;
  farmer_id?: string | null;
  buyer_id?: string | null;
  listing_type?: 'SELL' | 'BUY';
  buyer_name?: string | null;
  name: string;
  description?: string | null;
  price?: string | number | null;
  sale_price?: string | number | null;
  stock_quantity?: number;
  unit?: string;
  category_id?: string | null;
  category_name?: string | null;
  category_slug?: string | null;
  image_url?: string | null;
  farm_name?: string | null;
  farm_location?: string | null;
  farmer_name?: string | null;
  farm_verified?: boolean;
  contact_email?: string | null;
  contact_phone?: string | null;
  is_organic?: boolean;
  is_seasonal?: boolean;
  status?: 'draft' | 'published' | 'archived';
  created_at?: string;
  images?: ProductImage[];
  available_until?: string | null;
  response_count?: string | number;
  responses?: BuyRequestResponse[];
};

export type BuyRequestResponse = {
  id: string;
  buy_request_id: string;
  seller_id: string;
  product_id?: string | null;
  quote_price?: string | number | null;
  message: string;
  seller_name?: string | null;
  seller_email?: string | null;
  seller_phone?: string | null;
  farm_name?: string | null;
  farm_location?: string | null;
  seller_verified?: boolean;
  matched_product_name?: string | null;
  created_at: string;
};

export type ProductList = {
  products: Product[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    pages: number;
  };
};

export type AuthResponse = {
  user: User;
  accessToken: string;
  refreshToken: string;
};

export type FarmerProfile = {
  user_id: string;
  farm_name: string;
  farm_location?: string | null;
  farm_description?: string | null;
  phone?: string | null;
  email?: string;
  first_name?: string;
  last_name?: string;
};
