const trimTrailingSlash = (value: string) => value.replace(/\/+$/, '');

const getWindowOrigin = () => {
  if (typeof window === 'undefined') return '';
  return trimTrailingSlash(window.location.origin);
};

const getLocalBackendOrigin = () => {
  if (typeof window === 'undefined') return 'http://localhost:8000';

  const { protocol, hostname } = window.location;
  const isLocalHost = ['localhost', '127.0.0.1', '0.0.0.0'].includes(hostname);

  if (isLocalHost) {
    return `${protocol}//${hostname}:8000`;
  }

  return getWindowOrigin();
};

export const getBackendOrigin = () => {
  const configuredOrigin = import.meta.env.VITE_BACKEND_ORIGIN as string | undefined;
  if (configuredOrigin) return trimTrailingSlash(configuredOrigin);
  return getLocalBackendOrigin();
};

export const getApiBaseUrl = () => {
  const configuredApiBaseUrl = import.meta.env.VITE_API_BASE_URL as string | undefined;
  if (configuredApiBaseUrl) return `${trimTrailingSlash(configuredApiBaseUrl)}/`;
  return `${getBackendOrigin()}/api/`;
};

export const toAbsoluteAssetUrl = (url?: string | null): string => {
  if (!url) return '';
  if (/^https?:\/\//i.test(url)) return url;
  if (url.startsWith('//')) return `https:${url}`;
  if (url.startsWith('data:') || url.startsWith('blob:')) return url;
  return `${getBackendOrigin()}${url.startsWith('/') ? '' : '/'}${url}`;
};
