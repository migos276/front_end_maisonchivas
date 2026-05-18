import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import api from '../lib/api';
import { toAbsoluteAssetUrl } from '../lib/backend';

export interface CartItemUI {
  id: string;
  slug?: string;
  name: string;
  price: number;
  images: string[];
  selectedSize: string;
  selectedColor: string;
  quantity: number;
}

export interface CartUI {
  id: string;
  items: CartItemUI[];
  itemsCount: number;
  subtotal: number;
  shippingCost: number;
  total: number;
}

interface CartMutationPayload {
  variant_id?: string;
  product_id?: string | number;
  quantity: number;
}

const mapBackendCart = (data: any): CartUI => {
  const backendItems = Array.isArray(data?.items) ? data.items : [];
  const items: CartItemUI[] = backendItems.map((item: any) => ({
    id: String(item.id),
    slug: item.product_slug || '',
    name: item.product_name || 'Produit',
    price: Number(item.unit_price || 0),
    images: item.product_image ? [toAbsoluteAssetUrl(item.product_image)] : [],
    selectedSize: item.variant?.size || '-',
    selectedColor: item.variant?.color || '-',
    quantity: Number(item.quantity || 1),
  }));

  const fallbackItemsCount = items.reduce((sum, item) => sum + item.quantity, 0);

  return {
    id: String(data?.id || ''),
    items,
    itemsCount: Number(data?.items_count ?? fallbackItemsCount),
    subtotal: Number(data?.subtotal || 0),
    shippingCost: Number(data?.shipping_cost || 0),
    total: Number(data?.total || 0),
  };
};

const CART_QUERY_KEY = ['cart'];

const syncCartCache = (queryClient: ReturnType<typeof useQueryClient>, data: any) => {
  queryClient.setQueryData(CART_QUERY_KEY, mapBackendCart(data));
};

export const useCart = () =>
  useQuery({
    queryKey: CART_QUERY_KEY,
    queryFn: async () => {
      const res = await api.get('cart/');
      return mapBackendCart(res.data);
    },
  });

export const useAddToCart = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: CartMutationPayload) => {
      const res = await api.post('cart/add/', payload);
      return res.data;
    },
    onSuccess: (data) => syncCartCache(queryClient, data),
  });
};

export const useUpdateCartItem = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ itemId, quantity }: { itemId: string; quantity: number }) => {
      const res = await api.patch(`cart/items/${itemId}/`, { quantity });
      return res.data;
    },
    onSuccess: (data) => syncCartCache(queryClient, data),
  });
};

export const useRemoveCartItem = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (itemId: string) => {
      const res = await api.delete(`cart/items/${itemId}/delete/`);
      return res.data;
    },
    onSuccess: (data) => syncCartCache(queryClient, data),
  });
};
