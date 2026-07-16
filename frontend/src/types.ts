export type Role = "admin" | "seller" | "customer";

export interface User {
  id: number;
  username: string;
  email: string;
  role: Role;
  first_name?: string;
  last_name?: string;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  product_count: number;
}

export interface Product {
  id: number;
  name: string;
  slug: string;
  description: string;
  price: string;
  stock: number;
  in_stock: boolean;
  is_active: boolean;
  image_url: string;
  category: number | null;
  category_name: string | null;
  seller: number;
  seller_name: string;
  avg_rating: number | null;
  review_count: number;
  created_at: string;
}

export interface Review {
  id: number;
  product: number;
  customer: number;
  customer_name: string;
  rating: number;
  comment: string;
  created_at: string;
}

export interface WishlistItem {
  id: number;
  product: Product;
  created_at: string;
}

export interface DashboardData {
  revenue: number;
  units_sold: number;
  order_count: number;
  products: { total: number; active: number; out_of_stock: number };
  sales_series: { day: string; revenue: number; units: number }[];
  top_products: { name: string; revenue: number; units: number }[];
  recent_orders: {
    order_id: number;
    status: string;
    created_at: string;
    product_name: string;
    quantity: number;
    unit_price: number;
  }[];
}

export interface CartItem {
  id: number;
  product: Product;
  quantity: number;
  subtotal: string;
}

export interface Cart {
  id: number;
  items: CartItem[];
  total: string;
}

export interface OrderItem {
  id: number;
  product: number;
  product_name: string;
  quantity: number;
  unit_price: string;
  subtotal: string;
}

export interface Order {
  id: number;
  customer: number;
  customer_name: string;
  status: "pending" | "paid" | "shipped" | "delivered" | "cancelled";
  total: string;
  items: OrderItem[];
  created_at: string;
}

export interface Paginated<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}
