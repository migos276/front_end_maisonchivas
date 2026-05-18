import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { getApiBaseUrl } from './backend';

const AUTH_PUBLIC_ENDPOINT_PREFIXES = [
  'auth/login/',
  'auth/register/',
  'auth/token/refresh/',
  'auth/password/reset/',
  'auth/password/reset/confirm/',
];

const isPublicProductsEndpoint = (path: string) =>
  path.startsWith('products/') && !path.startsWith('products/admin/');

const isPublicCartEndpoint = (path: string) => path.startsWith('cart/');

export const api = axios.create({
  baseURL: getApiBaseUrl(),
  withCredentials: true,
});

type RetriableRequestConfig = InternalAxiosRequestConfig & {
  _retry?: boolean;
};

const ensureHeaders = (headers: InternalAxiosRequestConfig['headers']) =>
  (headers ?? {}) as NonNullable<InternalAxiosRequestConfig['headers']>;

let refreshPromise: Promise<string | null> | null = null;

const clearStoredAuth = () => {
  localStorage.removeItem('token');
  localStorage.removeItem('refresh');
  localStorage.removeItem('admin_session');
};

const syncAdminSessionTokens = (access: string, refresh?: string) => {
  const rawSession = localStorage.getItem('admin_session');
  if (!rawSession) return;

  try {
    const parsed = JSON.parse(rawSession) as { access?: string; refresh?: string };
    const nextSession = {
      ...parsed,
      access,
      refresh: refresh || parsed.refresh,
    };
    localStorage.setItem('admin_session', JSON.stringify(nextSession));
  } catch {
    localStorage.removeItem('admin_session');
  }
};

const refreshAccessToken = async (): Promise<string | null> => {
  if (refreshPromise) return refreshPromise;

  const refresh = localStorage.getItem('refresh');
  if (!refresh) return null;

  refreshPromise = api
    .post<{ access?: string; refresh?: string }>('auth/token/refresh/', { refresh })
    .then((response) => {
      const nextAccess = response.data?.access;
      if (!nextAccess) return null;

      const nextRefresh = response.data?.refresh;
      localStorage.setItem('token', nextAccess);
      if (nextRefresh) {
        localStorage.setItem('refresh', nextRefresh);
      }
      syncAdminSessionTokens(nextAccess, nextRefresh);
      return nextAccess;
    })
    .catch(() => {
      clearStoredAuth();
      return null;
    })
    .finally(() => {
      refreshPromise = null;
    });

  return refreshPromise;
};

// Request interceptor for auth token (later)
api.interceptors.request.use((config) => {
  // Never attach bearer token to public endpoints.
  const requestPath = config.url || '';
  if (
    isPublicProductsEndpoint(requestPath) ||
    isPublicCartEndpoint(requestPath) ||
    AUTH_PUBLIC_ENDPOINT_PREFIXES.some((prefix) => requestPath.startsWith(prefix))
  ) {
    return config;
  }
  
  const token = localStorage.getItem('token');
  if (token) {
    config.headers = ensureHeaders(config.headers);
    config.headers.Authorization = `Bearer ${token}`;
  }

  // Let Axios/browser set proper multipart boundaries automatically.
  if (config.data instanceof FormData && config.headers) {
    delete (config.headers as Record<string, string>)['Content-Type'];
  }
  return config;
});

// Response interceptor for errors
api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as RetriableRequestConfig | undefined;
    const statusCode = error.response?.status;
    const requestPath = originalRequest?.url || '';
    const isPublicRequest =
      isPublicProductsEndpoint(requestPath) ||
      isPublicCartEndpoint(requestPath) ||
      AUTH_PUBLIC_ENDPOINT_PREFIXES.some((prefix) => requestPath.startsWith(prefix));

    if (statusCode === 401 && originalRequest && !originalRequest._retry && !isPublicRequest) {
      originalRequest._retry = true;
      const nextAccess = await refreshAccessToken();

      if (nextAccess) {
        originalRequest.headers = ensureHeaders(originalRequest.headers);
        originalRequest.headers.Authorization = `Bearer ${nextAccess}`;
        return api.request(originalRequest);
      }
    }

    if (statusCode === 401) {
      clearStoredAuth();
    }

    console.error('API Error:', error.response?.data || error.message);
    return Promise.reject(error);
  }
);

export default api;

export const getApiErrorMessage = (error: unknown, fallback = 'Une erreur est survenue.') => {
  if (axios.isAxiosError(error)) {
    const responseDetail = error.response?.data;

    if (typeof responseDetail === 'string' && responseDetail.trim()) {
      return responseDetail;
    }

    if (
      responseDetail &&
      typeof responseDetail === 'object' &&
      'detail' in responseDetail &&
      typeof responseDetail.detail === 'string' &&
      responseDetail.detail.trim()
    ) {
      return responseDetail.detail;
    }

    if (error.code === 'ERR_NETWORK') {
      return "Connexion au serveur impossible. Vérifiez que l'API backend est accessible.";
    }
  }

  if (error instanceof Error && error.message.trim()) {
    return error.message;
  }

  return fallback;
};
