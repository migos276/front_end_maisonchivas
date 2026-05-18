import api from './api';

const USER_SESSION_KEY = 'user_session';

type RequestMethod = 'get' | 'post' | 'patch' | 'put' | 'delete';

interface FallbackRequestOptions {
  method?: RequestMethod;
  candidates: string[];
  data?: unknown;
}

const extractListPayload = <T>(value: unknown): T[] => {
  if (Array.isArray(value)) return value as T[];
  if (value && typeof value === 'object' && Array.isArray((value as { results?: unknown[] }).results)) {
    return (value as { results: T[] }).results;
  }
  return [];
};

export interface AccountAddress {
  id: string;
  label: 'home' | 'office' | 'other';
  full_name: string;
  phone: string;
  country: string;
  city: string;
  district: string;
  street: string;
  is_default: boolean;
  created_at: string;
}

export interface AccountUser {
  id: string;
  email: string;
  username: string;
  first_name: string;
  last_name: string;
  full_name: string;
  phone?: string;
  avatar?: string | null;
  date_of_birth?: string | null;
  gender?: string;
  language?: string;
  tier: 'rookie' | 'king' | 'legend' | string;
  tier_display?: string;
  loyalty_points: number;
  date_joined: string;
  is_staff?: boolean;
  addresses?: AccountAddress[];
}

export interface AccountSession {
  access: string;
  refresh: string;
  user: AccountUser;
}

export interface AccountOrder {
  id: string;
  order_number: string;
  status: string;
  payment_status: string;
  total: number;
  created_at: string;
}

export interface AccountWishlistItem {
  id: string;
  added_at: string;
  product: {
    id: string;
    name: string;
    slug: string;
    base_price: number;
    sale_price?: number | null;
    primary_image?: {
      image: string;
      alt_text?: string;
    } | null;
    in_stock?: boolean;
  };
}

export interface AccountWishlist {
  id: string;
  items_count: number;
  items: AccountWishlistItem[];
}

interface RegisterPayload {
  email: string;
  username: string;
  password: string;
  password_confirm: string;
  first_name?: string;
  last_name?: string;
}

interface ProfileUpdatePayload {
  first_name?: string;
  last_name?: string;
  phone?: string;
  date_of_birth?: string | null;
  gender?: string;
  language?: string;
}

interface AddressPayload {
  label: 'home' | 'office' | 'other';
  full_name: string;
  phone: string;
  country: string;
  city: string;
  district?: string;
  street: string;
  is_default?: boolean;
}

const requestWithFallback = async <T>({
  method = 'get',
  candidates,
  data,
}: FallbackRequestOptions): Promise<T> => {
  let lastError: unknown;

  for (const candidate of candidates) {
    try {
      const response = await api.request<T>({
        method,
        url: candidate,
        data,
      });
      return response.data;
    } catch (error) {
      const statusCode = (error as { response?: { status?: number } })?.response?.status;
      if (statusCode && ![404, 405].includes(statusCode)) {
        throw error;
      }
      lastError = error;
    }
  }

  throw lastError instanceof Error ? lastError : new Error('Request failed');
};

export const getCustomerSession = (): AccountSession | null => {
  try {
    const raw = localStorage.getItem(USER_SESSION_KEY);
    return raw ? (JSON.parse(raw) as AccountSession) : null;
  } catch {
    return null;
  }
};

export const storeCustomerSession = (session: AccountSession) => {
  localStorage.setItem(USER_SESSION_KEY, JSON.stringify(session));
  localStorage.setItem('token', session.access);
  localStorage.setItem('refresh', session.refresh);
};

export const clearCustomerSession = () => {
  localStorage.removeItem(USER_SESSION_KEY);
  localStorage.removeItem('token');
  localStorage.removeItem('refresh');
};

export const loginCustomer = async (email: string, password: string): Promise<AccountSession> => {
  const response = await requestWithFallback<AccountSession>({
    method: 'post',
    candidates: ['auth/login/', 'users/login/'],
    data: { email, password },
  });

  storeCustomerSession(response);
  return response;
};

export const registerCustomer = async (payload: RegisterPayload): Promise<AccountSession> => {
  await requestWithFallback({
    method: 'post',
    candidates: ['auth/register/', 'users/register/'],
    data: payload,
  });

  return loginCustomer(payload.email, payload.password);
};

export const logoutCustomer = async () => {
  const refresh = localStorage.getItem('refresh');

  try {
    if (refresh) {
      await requestWithFallback({
        method: 'post',
        candidates: ['auth/logout/', 'users/logout/'],
        data: { refresh },
      });
    }
  } finally {
    clearCustomerSession();
  }
};

export const fetchCustomerProfile = () =>
  requestWithFallback<AccountUser>({
    candidates: ['auth/me/', 'users/me/'],
  });

export const updateCustomerProfile = (payload: ProfileUpdatePayload) =>
  requestWithFallback<AccountUser>({
    method: 'patch',
    candidates: ['auth/me/', 'users/me/'],
    data: payload,
  });

export const changeCustomerPassword = (oldPassword: string, newPassword: string) =>
  requestWithFallback<{ detail: string }>({
    method: 'post',
    candidates: ['auth/password/change/', 'users/password/change/'],
    data: {
      old_password: oldPassword,
      new_password: newPassword,
      new_password_confirm: newPassword,
    },
  });

export const deleteCustomerAccount = () =>
  requestWithFallback({
    method: 'delete',
    candidates: ['auth/me/delete/', 'users/me/delete/'],
  });

export const fetchCustomerAddresses = () =>
  requestWithFallback<unknown>({
    candidates: ['auth/addresses/', 'users/addresses/'],
  }).then((data) => extractListPayload<AccountAddress>(data));

export const createCustomerAddress = (payload: AddressPayload) =>
  requestWithFallback<AccountAddress>({
    method: 'post',
    candidates: ['auth/addresses/', 'users/addresses/'],
    data: payload,
  });

export const updateCustomerAddress = (id: string, payload: Partial<AddressPayload>) =>
  requestWithFallback<AccountAddress>({
    method: 'patch',
    candidates: [`auth/addresses/${id}/`, `users/addresses/${id}/`],
    data: payload,
  });

export const removeCustomerAddress = (id: string) =>
  requestWithFallback({
    method: 'delete',
    candidates: [`auth/addresses/${id}/`, `users/addresses/${id}/`],
  });

export const setDefaultCustomerAddress = (id: string) =>
  requestWithFallback<AccountAddress>({
    method: 'patch',
    candidates: [`auth/addresses/${id}/set_default/`, `users/addresses/${id}/set_default/`],
  });

export const fetchCustomerOrders = () =>
  requestWithFallback<unknown>({
    candidates: ['orders/'],
  }).then((data) => extractListPayload<AccountOrder>(data));

export const fetchCustomerWishlist = () =>
  requestWithFallback<AccountWishlist>({
    candidates: ['wishlist/'],
  });

export const removeWishlistProduct = (productId: string) =>
  requestWithFallback<AccountWishlist>({
    method: 'delete',
    candidates: [`wishlist/remove/${productId}/`],
  });

export const addWishlistToCart = () =>
  requestWithFallback({
    method: 'post',
    candidates: ['wishlist/cart/'],
  });

export const extractApiErrorMessage = (
  error: unknown,
  fallback = 'Une erreur est survenue.'
): string => {
  const data = (error as { response?: { data?: unknown } })?.response?.data;

  if (!data) return fallback;
  if (typeof data === 'string') return data;

  if (typeof data === 'object') {
    const asRecord = data as Record<string, unknown>;
    const detail = asRecord.detail;
    if (typeof detail === 'string') return detail;

    for (const value of Object.values(asRecord)) {
      if (typeof value === 'string') return value;
      if (Array.isArray(value) && typeof value[0] === 'string') return value[0];
    }
  }

  return fallback;
};
