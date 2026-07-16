import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { WishlistAPI } from "../api/endpoints";
import type { WishlistItem } from "../types";
import { useAuth } from "./AuthContext";

interface WishlistState {
  items: WishlistItem[];
  ids: Set<number>;
  refresh: () => Promise<void>;
  toggle: (productId: number) => Promise<boolean>;
}

const WishlistContext = createContext<WishlistState | undefined>(undefined);

export function WishlistProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [items, setItems] = useState<WishlistItem[]>([]);

  const refresh = useCallback(async () => {
    if (user?.role === "customer") {
      setItems(await WishlistAPI.list());
    } else {
      setItems([]);
    }
  }, [user]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const toggle = async (productId: number) => {
    const { wishlisted } = await WishlistAPI.toggle(productId);
    await refresh();
    return wishlisted;
  };

  const ids = new Set(items.map((i) => i.product.id));

  return (
    <WishlistContext.Provider value={{ items, ids, refresh, toggle }}>
      {children}
    </WishlistContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useWishlist() {
  const ctx = useContext(WishlistContext);
  if (!ctx) throw new Error("useWishlist must be used within WishlistProvider");
  return ctx;
}
