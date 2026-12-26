
"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";

export type CartItem = {
  _id: string;
  itemName: string;
  price: number;
  category?: string;
  location?: string;
  quantity: number;
};

type CartContextType = {
  cart: CartItem[];
  totalItems: number;
  totalPrice: number;
  addToCart: (pizza: Omit<CartItem, "quantity">) => void;
  updateQuantity: (id: string, quantity: number) => void;
  removeFromCart: (id: string) => void;
  clearCart: () => void;
};

const CartContext = createContext<CartContextType | undefined>(
  undefined
);

const STORAGE_KEY = "pizzahub-cart";

// Keep the same server snapshot reference.
const EMPTY_CART: CartItem[] = [];

let cartSnapshot: CartItem[] = [];
let initialized = false;

const listeners = new Set<() => void>();

function getSavedCart(): CartItem[] {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);

    if (!saved) return [];

    const parsed: unknown = JSON.parse(saved);

    if (!Array.isArray(parsed)) return [];

    return parsed.filter(
      (item): item is CartItem =>
        typeof item._id === "string" &&
        typeof item.itemName === "string" &&
        typeof item.price === "number" &&
        Number.isFinite(item.price) &&
        typeof item.quantity === "number" &&
        Number.isInteger(item.quantity) &&
        item.quantity >= 1 &&
        item.quantity <= 20
    );
  } catch (error) {
    console.error("Could not load cart:", error);
    return [];
  }
}

function initializeCart() {
  if (initialized || typeof window === "undefined") {
    return;
  }

  initialized = true;
  cartSnapshot = getSavedCart();
}

function getCartSnapshot(): CartItem[] {
  initializeCart();
  return cartSnapshot;
}

function getServerSnapshot(): CartItem[] {
  return EMPTY_CART;
}

function subscribe(callback: () => void) {
  listeners.add(callback);

  return () => {
    listeners.delete(callback);
  };
}

function updateCart(nextCart: CartItem[]) {
  // Initialize before making any changes.
  initializeCart();

  cartSnapshot = nextCart;

  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(cartSnapshot)
    );
  } catch (error) {
    console.error("Could not save cart:", error);
  }

  listeners.forEach((listener) => listener());
}

export function CartProvider({
  children,
}: {
  children: ReactNode;
}) {
  const cart = useSyncExternalStore(
    subscribe,
    getCartSnapshot,
    getServerSnapshot
  );

  const addToCart = useCallback(
    (pizza: Omit<CartItem, "quantity">) => {
      const current = getCartSnapshot();

      const existing = current.find(
        (item) => item._id === pizza._id
      );

      if (existing) {
        updateCart(
          current.map((item) =>
            item._id === pizza._id
              ? {
                  ...item,
                  quantity: Math.min(
                    item.quantity + 1,
                    20
                  ),
                }
              : item
          )
        );

        return;
      }

      updateCart([
        ...current,
        {
          ...pizza,
          quantity: 1,
        },
      ]);
    },
    []
  );

  const updateQuantity = useCallback(
    (id: string, quantity: number) => {
      if (
        !Number.isInteger(quantity) ||
        quantity < 1 ||
        quantity > 20
      ) {
        return;
      }

      const current = getCartSnapshot();

      updateCart(
        current.map((item) =>
          item._id === id
            ? { ...item, quantity }
            : item
        )
      );
    },
    []
  );

  const removeFromCart = useCallback((id: string) => {
    const current = getCartSnapshot();

    updateCart(
      current.filter((item) => item._id !== id)
    );
  }, []);

  const clearCart = useCallback(() => {
    updateCart([]);
  }, []);

  const totalItems = useMemo(
    () =>
      cart.reduce(
        (total, item) => total + item.quantity,
        0
      ),
    [cart]
  );

  const totalPrice = useMemo(
    () =>
      cart.reduce(
        (total, item) =>
          total + item.price * item.quantity,
        0
      ),
    [cart]
  );

  const value = useMemo(
    () => ({
      cart,
      totalItems,
      totalPrice,
      addToCart,
      updateQuantity,
      removeFromCart,
      clearCart,
    }),
    [
      cart,
      totalItems,
      totalPrice,
      addToCart,
      updateQuantity,
      removeFromCart,
      clearCart,
    ]
  );

  return (
    <CartContext.Provider value={value}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);

  if (!context) {
    throw new Error(
      "useCart must be used inside CartProvider"
    );
  }

  return context;
}
