import { useQuery } from '@tanstack/react-query';
import api from '../lib/api';
import { ProductUI, mapBackendToProductUI } from '../types';

const normalizeProductsResponse = (data: unknown) => {
  if (Array.isArray(data)) {
    return {
      results: data.map(mapBackendToProductUI),
      count: data.length,
      totalPages: 1,
    };
  }

  if (data && typeof data === 'object') {
    const payload = data as {
      results?: unknown[];
      count?: number | string;
      total_pages?: number | string;
      totalPages?: number | string;
    };

    if (Array.isArray(payload.results)) {
      const count =
        typeof payload.count === 'number'
          ? payload.count
          : Number(payload.count ?? payload.results.length) || payload.results.length;
      const totalPages =
        Number(payload.total_pages ?? payload.totalPages ?? 1) || 1;

      return {
        results: payload.results.map(mapBackendToProductUI),
        count,
        totalPages,
      };
    }
  }

  return {
    results: [] as ProductUI[],
    count: 0,
    totalPages: 1,
  };
};

export const useProducts = (endpoint = 'products/', options = {}) => {
  return useQuery({
    queryKey: ['products', endpoint],
    queryFn: async () => {
      const res = await api.get(endpoint);
      return normalizeProductsResponse(res.data);
    },
    ...options,
  });
};

export const useProduct = (slugOrId: string | number) => {
  return useQuery({
    queryKey: ['product', slugOrId],
    queryFn: () => api.get(`products/${slugOrId}/`).then((res) => mapBackendToProductUI(res.data)),
    enabled: !!slugOrId,
  });
};

export const useCategories = () => {
  return useQuery({
    queryKey: ['categories'],
    queryFn: () => api.get('products/categories/').then(res => res.data),
  });
};

export const useFeaturedProducts = () => useProducts('products/featured/');
export const useNewDrops = () => useProducts('products/new-drops/');
export const useTrendingProducts = () => useProducts('products/trending/');
