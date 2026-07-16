import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { CartAPI } from "../api/endpoints";
import type { Cart } from "../types";
import { useAuth } from "./AuthContext";

interface CartState {
  cart: Cart | null;
  itemCount: number;
  refresh: () => Promise<void>;
  add: (productId: number, quantity?: number) => Promise<void>;
  updateQty: (itemId: number, quantity: number) => Promise<void>;
  remove: (itemId: number) => Promise<void>;
}

const CartContext = createContext<CartState | undefined>(undefined);

export function CartProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [cart, setCart] = useState<Cart | null>(null);

  const refresh = useCallback(async () => {
    if (user?.role === "customer") {
      setCart(await CartAPI.get());
    } else {
      setCart(null);
    }
  }, [user]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const add = async (productId: number, quantity = 1) => {
    await CartAPI.addItem(productId, quantity);
    await refresh();
  };
  const updateQty = async (itemId: number, quantity: number) => {
    await CartAPI.updateItem(itemId, quantity);
    await refresh();
  };
  const remove = async (itemId: number) => {
    await CartAPI.removeItem(itemId);
    await refresh();
  };

  const itemCount =
    cart?.items.reduce((sum, i) => sum + i.quantity, 0) ?? 0;

  return (
    <CartContext.Provider
      value={{ cart, itemCount, refresh, add, updateQty, remove }}
    >
      {children}
    </CartContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
