import {
  createContext,
  useCallback,
  useContext,
  useState,
  type ReactNode,
} from 'react';
import type { Product } from '../types/domain';

const STORAGE_KEY = 'tassar_wishlist_items';

function readInitialWishlist(): Product[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

interface WishlistContextValue {
  wishlistItems: Product[];
  isInWishlist: (productId: string) => boolean;
  toggleWishlist: (product: Product) => boolean;
  removeFromWishlist: (productId: string) => void;
  clearWishlist: () => void;
}

const WishlistContext = createContext<WishlistContextValue | undefined>(undefined);

export function WishlistProvider({ children }: { children: ReactNode }) {
  const [wishlistItems, setWishlistItems] = useState<Product[]>(readInitialWishlist);

  const persist = useCallback((nextItems: Product[]) => {
    setWishlistItems(nextItems);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nextItems));
  }, []);

  const isInWishlist = useCallback(
    (productId: string) => wishlistItems.some((item) => item.id === productId),
    [wishlistItems],
  );

  const toggleWishlist = useCallback(
    (product: Product): boolean => {
      const exists = wishlistItems.some((item) => item.id === product.id);
      if (exists) {
        persist(wishlistItems.filter((item) => item.id !== product.id));
        return false;
      }
      persist([product, ...wishlistItems]);
      return true;
    },
    [wishlistItems, persist],
  );

  const removeFromWishlist = useCallback(
    (productId: string) => {
      persist(wishlistItems.filter((item) => item.id !== productId));
    },
    [wishlistItems, persist],
  );

  const clearWishlist = useCallback(() => {
    persist([]);
  }, [persist]);

  return (
    <WishlistContext.Provider
      value={{
        wishlistItems,
        isInWishlist,
        toggleWishlist,
        removeFromWishlist,
        clearWishlist,
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist(): WishlistContextValue {
  const ctx = useContext(WishlistContext);
  if (!ctx) {
    throw new Error('useWishlist must be used within a WishlistProvider');
  }
  return ctx;
}
