import api from './api';
import { AdminSession } from '../types/admin';

const ADMIN_SESSION_KEY = 'admin_session';

type RequestMethod = 'get' | 'post' | 'patch' | 'put' | 'delete';

interface FallbackRequestOptions {
  method?: RequestMethod;
  candidates: string[];
  data?: unknown;
  params?: Record<string, string | number | boolean | undefined>;
  headers?: Record<string, string>;
}

export const adminPaths = {
  dashboard: {
    kpis: ['admin/dashboard/kpis/'],
    revenue: ['admin/dashboard/revenue/'],
    salesByCategory: ['admin/dashboard/sales-by-category/'],
    recentOrders: ['admin/dashboard/recent-orders/'],
    alerts: ['admin/dashboard/drop-alerts/'],
  },
  users: {
    list: ['users/admin/users/'],
    detail: (id: string) => [`users/admin/users/${id}/`],
  },
  products: {
    list: ['products/admin/products/'],
    detail: (id: string) => [`products/admin/products/${id}/`],
    duplicate: (id: string) => [`products/admin/products/${id}/duplicate/`],
    images: (id: string) => [`products/admin/products/${id}/images/`],
    lowStock: ['products/admin/products/low-stock/'],
  },
  categories: {
    list: ['products/admin/categories/'],
    detail: (id: string) => [`products/admin/categories/${id}/`],
  },
  orders: {
    list: ['orders/admin/'],
    detail: (id: string) => [`orders/admin/${id}/`],
    status: (id: string) => [`orders/admin/${id}/status/`],
  },
  coupons: {
    list: ['coupons/admin/coupons/'],
    detail: (id: string) => [`coupons/admin/coupons/${id}/`],
  },
};

export const extractListPayload = <T>(value: unknown): T[] => {
  if (Array.isArray(value)) return value as T[];
  if (value && typeof value === 'object' && Array.isArray((value as { results?: unknown[] }).results)) {
    return (value as { results: T[] }).results;
  }
  return [];
};

export const getAdminSession = (): AdminSession | null => {
  try {
    const raw = localStorage.getItem(ADMIN_SESSION_KEY);
    return raw ? (JSON.parse(raw) as AdminSession) : null;
  } catch {
    return null;
  }
};

export const storeAdminSession = (session: AdminSession) => {
  localStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(session));
  localStorage.setItem('token', session.access);
  localStorage.setItem('refresh', session.refresh);
};

export const clearAdminSession = () => {
  localStorage.removeItem(ADMIN_SESSION_KEY);
  localStorage.removeItem('token');
  localStorage.removeItem('refresh');
};

export const loginAdmin = async (email: string, password: string): Promise<AdminSession> => {
  const response = await api.post('auth/login/', { email, password });
  const session = response.data as AdminSession;

  if (!session.user?.is_staff) {
    clearAdminSession();
    throw new Error('Ce compte n’a pas les droits administrateur.');
  }

  storeAdminSession(session);
  return session;
};

export const logoutAdmin = async () => {
  const refresh = localStorage.getItem('refresh');

  try {
    if (refresh) {
      await api.post('auth/logout/', { refresh });
    }
  } catch {
    // Ignore logout API failures and clear local session anyway.
  } finally {
    clearAdminSession();
  }
};

export const requestWithFallback = async <T>({
  method = 'get',
  candidates,
  data,
  params,
  headers,
}: FallbackRequestOptions): Promise<T> => {
  let lastError: unknown;

  for (const candidate of candidates) {
    try {
      const response = await api.request<T>({
        method,
        url: candidate,
        data,
        params,
        headers,
      });
      return response.data;
    } catch (error) {
      const statusCode = (error as { response?: { status?: number } })?.response?.status;
      // Keep fallback behavior only for not-found / method mismatch routes.
      if (statusCode && ![404, 405].includes(statusCode)) {
        throw error;
      }
      lastError = error;
    }
  }

  throw lastError instanceof Error ? lastError : new Error('Admin request failed');
};
