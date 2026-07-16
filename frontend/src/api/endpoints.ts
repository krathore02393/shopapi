import { api } from "./client";
import type {
  Cart,
  Category,
  DashboardData,
  Order,
  Paginated,
  Product,
  Review,
  User,
  WishlistItem,
} from "../types";

export interface ProductQuery {
  search?: string;
  category?: string;
  ordering?: string;
  page?: number;
}

export const AuthAPI = {
  login: (username: string, password: string) =>
    api
      .post<{ access: string; refresh: string; user: User }>("/auth/login/", {
        username,
        password,
      })
      .then((r) => r.data),
  register: (payload: {
    username: string;
    email: string;
    password: string;
    role: string;
  }) => api.post<User>("/auth/register/", payload).then((r) => r.data),
  me: () => api.get<User>("/auth/me/").then((r) => r.data),
  requestPasswordReset: (email: string) =>
    api.post<{ detail: string }>("/auth/password/reset/", { email }).then((r) => r.data),
  confirmPasswordReset: (uid: string, token: string, new_password: string) =>
    api
      .post<{ detail: string }>("/auth/password/reset/confirm/", {
        uid,
        token,
        new_password,
      })
      .then((r) => r.data),
};

export const CatalogAPI = {
  categories: () =>
    api.get<Paginated<Category>>("/categories/").then((r) => r.data.results),
  products: (query: ProductQuery = {}) =>
    api
      .get<Paginated<Product>>("/products/", { params: query })
      .then((r) => r.data),
  product: (slug: string) =>
    api.get<Product>(`/products/${slug}/`).then((r) => r.data),
  reviews: (slug: string) =>
    api
      .get<Paginated<Review>>(`/products/${slug}/reviews/`)
      .then((r) => r.data.results),
  addReview: (slug: string, rating: number, comment: string) =>
    api
      .post<Review>(`/products/${slug}/reviews/`, { rating, comment })
      .then((r) => r.data),
};

export const WishlistAPI = {
  list: () =>
    api
      .get<Paginated<WishlistItem>>("/wishlist/")
      .then((r) => r.data.results),
  toggle: (productId: number) =>
    api
      .post<{ wishlisted: boolean }>("/wishlist/toggle/", {
        product_id: productId,
      })
      .then((r) => r.data),
  remove: (itemId: number) => api.delete(`/wishlist/${itemId}/`),
};

export const SellerAPI = {
  dashboard: () =>
    api.get<DashboardData>("/seller/dashboard/").then((r) => r.data),
};

export interface AssistantProduct {
  id: number;
  name: string;
  slug: string;
  price: string;
  image_url: string;
  in_stock: boolean;
  category: string | null;
}

export interface ReviewSummaryData {
  overview: string;
  pros: string[];
  cons: string[];
}

export const AIAPI = {
  config: () =>
    api.get<{ enabled: boolean }>("/ai/config/").then((r) => r.data),
  assistant: (message: string, history: { role: string; content: string }[]) =>
    api
      .post<{ reply: string; products: AssistantProduct[] }>("/ai/assistant/", {
        message,
        history,
      })
      .then((r) => r.data),
  reviewSummary: (slug: string) =>
    api
      .get<ReviewSummaryData>(`/ai/products/${slug}/review-summary/`)
      .then((r) => r.data),
  generateDescription: (name: string, category: string, keywords: string) =>
    api
      .post<{ description: string }>("/ai/generate-description/", {
        name,
        category,
        keywords,
      })
      .then((r) => r.data),
};

export const CartAPI = {
  get: () => api.get<Cart>("/cart/").then((r) => r.data),
  addItem: (productId: number, quantity = 1) =>
    api
      .post("/cart/items/", { product_id: productId, quantity })
      .then((r) => r.data),
  updateItem: (itemId: number, quantity: number) =>
    api.patch(`/cart/items/${itemId}/`, { quantity }).then((r) => r.data),
  removeItem: (itemId: number) => api.delete(`/cart/items/${itemId}/`),
};

export const OrderAPI = {
  list: () =>
    api.get<Paginated<Order>>("/orders/").then((r) => r.data.results),
  checkout: () => api.post<Order>("/orders/checkout/").then((r) => r.data),
};

export interface PaymentSession {
  provider: "razorpay" | "stripe" | "mock";
  mock: boolean;
  session_id: string;
  url?: string;
  amount: string;
  // Razorpay-only
  order_id?: string;
  key_id?: string;
  amount_paise?: number;
  currency?: string;
  customer_name?: string;
  customer_email?: string;
}

export interface ConfirmPayload {
  session_id: string;
  razorpay_payment_id?: string;
  razorpay_signature?: string;
}

export const PaymentAPI = {
  config: () =>
    api
      .get<{
        provider: string;
        mock: boolean;
        publishable_key: string;
        razorpay_key_id: string;
      }>("/payments/config/")
      .then((r) => r.data),
  createSession: () =>
    api
      .post<PaymentSession>("/payments/create-session/")
      .then((r) => r.data),
  confirm: (payload: ConfirmPayload) =>
    api.post<Order>("/payments/confirm/", payload).then((r) => r.data),
};
