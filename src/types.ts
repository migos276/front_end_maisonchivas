import { toAbsoluteAssetUrl } from './lib/backend';

export interface Category {
  id: string;
  name: string;
  slug: string;
  image: string | null;
  description: string;
  nb_products: number;
  is_active: boolean;
  children: Category[];
}

export type CategoryType = 'Streetwear' | 'Sneakers' | 'Accessoires' | 'Soldes' | 'Hauts' | 'Bas' | 'Vestes' | 'Robes' | 'Casquettes' | 'Sacs' | 'Bijoux' | 'Ceintures';

export interface BackendProduct {
  id: number | string;
  name: string;
  slug?: string;
  base_price: number;
  sale_price?: number;
  primary_image?: {
    image: string;
    alt_text?: string;
  } | null;
  category?: {
    id: number | string;
    name: string;
    slug?: string;
  } | number | string;
  category_name?: string;
  images?: Array<{
    image: string;
    alt_text?: string;
  }>;
  variants?: Array<{
    id?: string;
    size: string;
    color: string;
    color_hex: string;
    stock: number;
  }>;
  discount_percentage?: number;
  average_rating?: number;
  is_featured?: boolean;
  is_new_drop?: boolean;
  is_trending?: boolean;
  in_stock?: boolean;
  description?: string;
  total_stock?: number;
}

export interface ProductUI {
  id: string | number;
  slug: string;
  name: string;
  price: number;
  originalPrice?: number;
  category: string;
  categorySlug?: string;
  description?: string;
  images: string[];
  sizes: string[];
  colors: Array<{ name: string; hex: string }>;
  variants: Array<{ id: string; size: string; color: string; hex: string; stock: number }>;
  badges: string[];
  rating: number;
  reviewsCount?: number;
  stock: number;
  isNew?: boolean;
  isTrending?: boolean;
  isPromo?: boolean;
}

const toNumber = (value: unknown, fallback = 0): number => {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string') {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
};

// Mapper function
export const mapBackendToProductUI = (backendProduct: BackendProduct): ProductUI => {
  const mappedVariants = (backendProduct.variants || []).map((v) => ({
    id: String(v.id || ''),
    size: v.size,
    color: v.color,
    hex: v.color_hex,
    stock: toNumber(v.stock),
  }));

  const images = backendProduct.images?.length
    ? backendProduct.images.map((img) => toAbsoluteAssetUrl(img.image)).filter(Boolean)
    : backendProduct.primary_image?.image
      ? [toAbsoluteAssetUrl(backendProduct.primary_image.image)].filter(Boolean)
      : [];

  const normalizedCategory =
    backendProduct.category && typeof backendProduct.category === 'object'
      ? backendProduct.category
      : undefined;

  const basePrice = toNumber(backendProduct.base_price);
  const salePrice = backendProduct.sale_price == null ? undefined : toNumber(backendProduct.sale_price);

  return {
    id: backendProduct.id,
    slug: backendProduct.slug || '',
    name: backendProduct.name,
    price: salePrice ?? basePrice,
    originalPrice: salePrice != null ? basePrice : undefined,
    category: normalizedCategory?.name || backendProduct.category_name || '',
    categorySlug: normalizedCategory?.slug || '',
    description: backendProduct.description || '',
    images,
    sizes: Array.from(new Set(mappedVariants.map((v) => v.size))),
    colors: Array.from(
      new Map(mappedVariants.map((v) => [v.color, { name: v.color, hex: v.hex }])).values()
    ),
    variants: mappedVariants,
    badges: [],
    rating: toNumber(backendProduct.average_rating, 4.5),
    reviewsCount: 0,
    stock: mappedVariants.reduce((acc, v) => acc + v.stock, 0) || toNumber(backendProduct.total_stock),
    isNew: backendProduct.is_new_drop,
    isTrending: backendProduct.is_trending,
    isPromo: salePrice != null,
  };
};

export type Size = 'XS' | 'S' | 'M' | 'L' | 'XL' | 'XXL' | string;

export interface CartItem extends Omit<ProductUI, 'sizes' | 'colors'> {
  selectedSize: Size;
  selectedColor: string;
  quantity: number;
}

export interface Review {
  id: string;
  userName: string;
  rating: number;
  date: string;
  comment: string;
}

export interface Order {
  id: string;
  date: string;
  items: CartItem[];
  total: number;
  status: 'En attente' | 'En cours' | 'Livrée' | 'Annulée' | 'Expédiée';
  customerName: string;
}
