import { Platform } from 'react-native';
import { storage } from './storage';
import type { AuthResponse, Category, FarmerProfile, Product, ProductList, User } from './types';

const fallbackUrl = Platform.select({
  android: 'http://10.0.2.2:5000',
  default: 'http://localhost:5000',
});

export const API_URL = (process.env.EXPO_PUBLIC_API_URL || fallbackUrl).replace(/\/$/, '');

export const mediaUrl = (value?: string | null) => {
  if (!value) return '';
  if (/^(https?:|data:|blob:|file:)/i.test(value)) return value;
  return `${API_URL}/${value.replace(/^\//, '')}`;
};

type RequestOptions = Omit<RequestInit, 'body'> & {
  body?: unknown;
  authenticated?: boolean;
  retry?: boolean;
};

const parseResponse = async (response: Response) => {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return { error: text };
  }
};

export class ApiError extends Error {
  status: number;
  data: Record<string, unknown> | null;

  constructor(message: string, status: number, data: Record<string, unknown> | null) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const headers = new Headers(options.headers);
  if (Platform.OS !== 'web') headers.set('X-Bagimdan-Client', 'mobile');
  const isFormData = options.body instanceof FormData;
  if (!isFormData && options.body !== undefined) headers.set('Content-Type', 'application/json');

  if (options.authenticated) {
    const token = await storage.get('accessToken');
    if (token) headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
    body: options.body === undefined
      ? undefined
      : isFormData
        ? (options.body as FormData)
        : JSON.stringify(options.body),
  });

  if (response.status === 401 && options.authenticated && options.retry !== false) {
    const refreshToken = await storage.get('refreshToken');
    if (refreshToken) {
      const refresh = await fetch(`${API_URL}/api/auth/refresh`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Bagimdan-Client': 'mobile',
        },
        body: JSON.stringify({ refreshToken }),
      });
      const refreshData = await parseResponse(refresh);
      if (refresh.ok && refreshData?.accessToken) {
        await storage.set('accessToken', refreshData.accessToken);
        await storage.set('refreshToken', refreshData.refreshToken);
        return request<T>(path, { ...options, retry: false });
      }
    }
  }

  const data = await parseResponse(response);
  if (!response.ok) {
    const message = data?.error
      || (Array.isArray(data?.errors) && data.errors[0]?.msg)
      || 'Something went wrong. Please try again.';
    throw new ApiError(message, response.status, data);
  }
  return data as T;
}

const queryString = (params: Record<string, string | number | boolean | undefined>) => {
  const query = Object.entries(params)
    .filter(([, value]) => value !== undefined && value !== '')
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`)
    .join('&');
  return query ? `?${query}` : '';
};

export const api = {
  auth: {
    login: (email: string, password: string) =>
      request<AuthResponse>('/api/auth/login', {
        method: 'POST',
        body: { email: email.trim().toLowerCase(), password },
      }),
    register: (payload: Record<string, unknown>) =>
      request<AuthResponse>('/api/auth/register', { method: 'POST', body: payload }),
    me: () => request<User>('/api/auth/me', { authenticated: true }),
  },
  products: {
    list: (params: Record<string, string | number | boolean | undefined> = {}) =>
      request<ProductList>(`/api/products${queryString(params)}`),
    get: (id: string) => request<Product>(`/api/products/${id}`, { authenticated: true }),
    create: (payload: Record<string, unknown>) =>
      request<Product>('/api/products', { method: 'POST', body: payload, authenticated: true }),
    createBuyRequest: (payload: Record<string, unknown>) =>
      request<Product>('/api/products/buy-request', {
        method: 'POST',
        body: payload,
        authenticated: true,
      }),
    respondToBuyRequest: (id: string, payload: Record<string, unknown>) =>
      request(`/api/products/${id}/respond`, {
        method: 'POST',
        body: payload,
        authenticated: true,
      }),
    update: (id: string, payload: Record<string, unknown>) =>
      request<Product>(`/api/products/${id}`, {
        method: 'PUT',
        body: payload,
        authenticated: true,
      }),
    archive: (id: string) =>
      request<{ message: string }>(`/api/products/${id}`, {
        method: 'DELETE',
        authenticated: true,
      }),
  },
  categories: () => request<Category[]>('/api/categories'),
  wishlist: {
    list: () => request<Product[]>('/api/wishlist', { authenticated: true }),
    check: (id: string) =>
      request<{ inWishlist: boolean }>(`/api/wishlist/check/${id}`, { authenticated: true }),
    add: (id: string) =>
      request<{ message: string }>('/api/wishlist/add', {
        method: 'POST',
        body: { product_id: id },
        authenticated: true,
      }),
    remove: (id: string) =>
      request<{ message: string }>(`/api/wishlist/remove/${id}`, {
        method: 'DELETE',
        authenticated: true,
      }),
  },
  farmer: {
    profile: () =>
      request<FarmerProfile>('/api/farmer/profile', { authenticated: true }),
    updateProfile: (payload: Record<string, unknown>) =>
      request<FarmerProfile>('/api/farmer/profile', {
        method: 'PUT',
        body: payload,
        authenticated: true,
      }),
    products: (status?: string) =>
      request<ProductList>(`/api/farmer/products${queryString({ status, limit: 50 })}`, {
        authenticated: true,
      }),
    product: (id: string) =>
      request<Product>(`/api/farmer/products/${id}`, { authenticated: true }),
  },
  uploadProductImage: async (productId: string, asset: {
    uri: string;
    fileName?: string | null;
    mimeType?: string | null;
  }) => {
    const form = new FormData();
    form.append('product_id', productId);
    form.append('is_primary', 'true');
    const fileName = asset.fileName || `listing-${Date.now()}.jpg`;
    if (Platform.OS === 'web') {
      const blob = await fetch(asset.uri).then((response) => response.blob());
      form.append('image', blob, fileName);
    } else {
      form.append('image', {
        uri: asset.uri,
        name: fileName,
        type: asset.mimeType || 'image/jpeg',
      } as unknown as Blob);
    }
    return request<{ url: string }>('/api/uploads/product-image', {
      method: 'POST',
      body: form,
      authenticated: true,
    });
  },
};
