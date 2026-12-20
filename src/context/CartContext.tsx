import {
  createContext,
  useCallback,
  useContext,
  useState,
  type ReactNode,
} from 'react';
import type { CartItem, Product } from '../types/domain';

const STORAGE_KEY = 'tassar_cart_items';

function readInitialCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

interface CartContextValue {
  cartItems: CartItem[];
  isDrawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  addToCart: (product: Product, openOnAdd?: boolean) => void;
  updateQuantity: (id: string, delta: number) => void;
  removeFromCart: (id: string) => void;
  clearCart: () => void;
  getCartTotal: () => number;
  totalItemsCount: number;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);

export function CartProvider({ children }: { children: ReactNode }) {
  const [cartItems, setCartItems] = useState<CartItem[]>(readInitialCart);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const persist = useCallback((nextItems: CartItem[]) => {
    setCartItems(nextItems);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nextItems));
  }, []);

  const openDrawer = useCallback(() => {
    setIsDrawerOpen(true);
  }, []);

  const closeDrawer = useCallback(() => {
    setIsDrawerOpen(false);
  }, []);

  const addToCart = useCallback(
    (product: Product, openOnAdd = true) => {
      if (!product.inStock) return;
      const existing = cartItems.find((item) => item.id === product.id);
      if (existing) {
        persist(
          cartItems.map((item) =>
            item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item,
          ),
        );
      } else {
        persist([...cartItems, { ...product, quantity: 1 }]);
      }
      if (openOnAdd) {
        setIsDrawerOpen(true);
      }
    },
    [cartItems, persist],
  );

  const updateQuantity = useCallback(
    (id: string, delta: number) => {
      const updated = cartItems
        .map((item) =>
          item.id === id ? { ...item, quantity: item.quantity + delta } : item,
        )
        .filter((item) => item.quantity > 0);
      persist(updated);
    },
    [cartItems, persist],
  );

  const removeFromCart = useCallback(
    (id: string) => {
      persist(cartItems.filter((item) => item.id !== id));
    },
    [cartItems, persist],
  );

  const clearCart = useCallback(() => {
    persist([]);
  }, [persist]);

  const getCartTotal = useCallback(() => {
    return cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
  }, [cartItems]);

  const totalItemsCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        cartItems,
        isDrawerOpen,
        openDrawer,
        closeDrawer,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
        getCartTotal,
        totalItemsCount,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return ctx;
}
