export interface AdminSessionUser {
  id: string;
  email: string;
  username: string;
  first_name: string;
  last_name: string;
  full_name?: string;
  is_staff: boolean;
}

export interface AdminSession {
  access: string;
  refresh: string;
  user: AdminSessionUser;
}

export interface AdminKpis {
  total_sales_today: number;
  total_sales_today_growth: string;
  active_orders: number;
  new_customers: number;
  active_products: number;
}

export interface AdminRevenuePoint {
  label: string;
  revenue: number;
}

export interface AdminSalesCategory {
  category: string;
  total: number;
  percentage: number;
}

export interface AdminRecentOrder {
  order_number: string;
  customer: string;
  total: number;
  status: string;
  created_at: string;
}

export interface AdminAlert {
  type: string;
  product?: string;
  stock?: number;
  message: string;
  count?: number;
}

export interface AdminProduct {
  id: string;
  name: string;
  slug: string;
  category: string;
  base_price: number;
  sale_price?: number | null;
  status: string;
  is_active: boolean;
  total_stock?: number;
  created_at?: string;
  updated_at?: string;
}

export interface AdminCategory {
  id: string;
  name: string;
  slug: string;
  image?: string | null;
  description?: string;
  nb_products?: number;
  is_active: boolean;
  children?: AdminCategory[];
}

export interface AdminUser {
  id: string;
  email: string;
  username: string;
  first_name: string;
  last_name: string;
  full_name?: string;
  phone?: string;
  gender?: string;
  tier: string;
  loyalty_points: number;
  is_active: boolean;
  is_staff: boolean;
  date_joined: string;
  last_login?: string | null;
}

export interface AdminOrderItem {
  id: string;
  product_name: string;
  size: string;
  color: string;
  quantity: number;
  line_total: number;
}

export interface AdminOrder {
  id: string;
  order_number: string;
  user_email: string;
  status: string;
  payment_status: string;
  total: number;
  shipping_method: string;
  payment_method: string;
  created_at: string;
  updated_at: string;
  items?: AdminOrderItem[];
}

export interface AdminCoupon {
  id: string;
  code: string;
  type: string;
  value: number;
  min_order_amount: number;
  max_uses: number;
  current_uses: number;
  valid_from: string;
  valid_until: string;
  is_active: boolean;
  is_valid?: boolean;
}
