import { useCallback, useEffect, useRef, useState } from 'react';
import {
  DEFAULT_CATALOG,
  DEFAULT_CATEGORIES,
  DEFAULT_EMPTY_ADDRESS,
  STORE_CONFIG,
} from '../data/defaultCatalog';
import type {
  CartItem,
  Category,
  DeliveryAddress,
  LocalOrder,
  Product,
} from '../types/store';

const STORAGE_KEYS = {
  CART: 'g10story_cart_v1',
  ORDERS: 'g10story_orders_v1',
  ADDRESS: 'g10story_saved_address_v1',
} as const;

const SYNC_CHANNEL_NAME = 'g10story_local_sync';

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors safely
  }
}

export function useLocalStore() {
  const products: Product[] = DEFAULT_CATALOG;
  const categories: Category[] = DEFAULT_CATEGORIES;
  const storeWhatsapp = STORE_CONFIG.whatsappNumber;

  const [cart, setCart] = useState<CartItem[]>(() =>
    readStorage<CartItem[]>(STORAGE_KEYS.CART, []),
  );

  const [orders, setOrders] = useState<LocalOrder[]>(() =>
    readStorage<LocalOrder[]>(STORAGE_KEYS.ORDERS, []),
  );

  const [savedAddress, setSavedAddress] = useState<DeliveryAddress>(() =>
    readStorage<DeliveryAddress>(STORAGE_KEYS.ADDRESS, DEFAULT_EMPTY_ADDRESS),
  );

  const channelRef = useRef<BroadcastChannel | null>(null);

  const broadcastUpdate = useCallback((type: 'orders' | 'cart') => {
    try {
      channelRef.current?.postMessage({ type, at: Date.now() });
    } catch {
      // BroadcastChannel not supported
    }
  }, []);

  useEffect(() => {
    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel(SYNC_CHANNEL_NAME);
      channelRef.current = ch;
      ch.onmessage = (event) => {
        const type = event.data?.type;
        if (type === 'orders') {
          setOrders(readStorage<LocalOrder[]>(STORAGE_KEYS.ORDERS, []));
        } else if (type === 'cart') {
          setCart(readStorage<CartItem[]>(STORAGE_KEYS.CART, []));
        }
      };
    }

    const handleStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEYS.ORDERS && e.newValue) {
        try {
          setOrders(JSON.parse(e.newValue) as LocalOrder[]);
        } catch {
          // ignore
        }
      } else if (e.key === STORAGE_KEYS.CART && e.newValue) {
        try {
          setCart(JSON.parse(e.newValue) as CartItem[]);
        } catch {
          // ignore
        }
      }
    };

    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener('storage', handleStorage);
      channelRef.current?.close();
      channelRef.current = null;
    };
  }, []);

  const addToCart = useCallback(
    (product: Product, size: string, quantity: number): { ok: boolean } => {
      const qtyToAdd = Math.max(1, Math.floor(quantity));
      setCart((prev) => {
        const existingIndex = prev.findIndex(
          (i) => i.productId === product.id && i.size === size,
        );
        let nextCart: CartItem[];
        if (existingIndex >= 0) {
          nextCart = prev.map((item, idx) =>
            idx === existingIndex
              ? { ...item, quantity: item.quantity + qtyToAdd }
              : item,
          );
        } else {
          nextCart = [
            ...prev,
            {
              productId: product.id,
              sku: product.sku,
              name: product.name,
              category: product.category,
              image: product.image,
              size,
              unitPrice: product.price,
              quantity: qtyToAdd,
            },
          ];
        }
        writeStorage(STORAGE_KEYS.CART, nextCart);
        return nextCart;
      });
      broadcastUpdate('cart');
      return { ok: true };
    },
    [broadcastUpdate],
  );

  const updateCartItemQuantity = useCallback(
    (productId: string, size: string, nextQty: number) => {
      setCart((prev) => {
        let nextCart: CartItem[];
        if (nextQty <= 0) {
          nextCart = prev.filter(
            (i) => !(i.productId === productId && i.size === size),
          );
        } else {
          nextCart = prev.map((i) =>
            i.productId === productId && i.size === size
              ? { ...i, quantity: Math.max(1, Math.floor(nextQty)) }
              : i,
          );
        }
        writeStorage(STORAGE_KEYS.CART, nextCart);
        return nextCart;
      });
      broadcastUpdate('cart');
    },
    [broadcastUpdate],
  );

  const removeFromCart = useCallback(
    (productId: string, size: string) => {
      setCart((prev) => {
        const nextCart = prev.filter(
          (i) => !(i.productId === productId && i.size === size),
        );
        writeStorage(STORAGE_KEYS.CART, nextCart);
        return nextCart;
      });
      broadcastUpdate('cart');
    },
    [broadcastUpdate],
  );

  const clearCart = useCallback(() => {
    setCart([]);
    writeStorage(STORAGE_KEYS.CART, []);
    broadcastUpdate('cart');
  }, [broadcastUpdate]);

  const persistAddress = useCallback((address: DeliveryAddress) => {
    setSavedAddress(address);
    writeStorage(STORAGE_KEYS.ADDRESS, address);
  }, []);

  const recordOrder = useCallback(
    (order: LocalOrder, clearBagAfter: boolean) => {
      setOrders((prev) => {
        const nextOrders = [order, ...prev];
        writeStorage(STORAGE_KEYS.ORDERS, nextOrders);
        return nextOrders;
      });
      broadcastUpdate('orders');

      if (clearBagAfter) {
        clearCart();
      }
    },
    [broadcastUpdate, clearCart],
  );

  const deleteOrder = useCallback(
    (orderId: string) => {
      setOrders((prev) => {
        const nextOrders = prev.filter((o) => o.id !== orderId);
        writeStorage(STORAGE_KEYS.ORDERS, nextOrders);
        return nextOrders;
      });
      broadcastUpdate('orders');
    },
    [broadcastUpdate],
  );

  const clearOrderHistory = useCallback(() => {
    setOrders([]);
    writeStorage(STORAGE_KEYS.ORDERS, []);
    broadcastUpdate('orders');
  }, [broadcastUpdate]);

  return {
    products,
    categories,
    cart,
    orders,
    savedAddress,
    storeWhatsapp,
    addToCart,
    updateCartItemQuantity,
    removeFromCart,
    clearCart,
    persistAddress,
    recordOrder,
    deleteOrder,
    clearOrderHistory,
  };
}
