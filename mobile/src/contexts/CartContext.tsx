import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface CartItem {
  eventId: string;
  eventTitle: string;
  eventDate: string;
  ticketTypeId: string;
  ticketTypeName: string;
  ticketTypeDescription?: string;
  price: number;
  quantity: number;
}

export interface CartBundle {
  id: string;
  orderIds: string[];
  totalAmount: number;
  createdAt: string;
  items: { eventTitle: string; ticketTypeName: string; ticketTypeDescription?: string; quantity: number; price: number }[];
}

interface CartContextType {
  items: CartItem[];
  addItem: (item: CartItem) => void;
  removeItem: (eventId: string, ticketTypeId: string) => void;
  updateQuantity: (eventId: string, ticketTypeId: string, qty: number) => void;
  clearCart: () => void;
  getItemCount: () => number;
  getTotal: () => number;
  saveBundle: (orderIds: string[], cartItems: CartItem[]) => Promise<string>;
  getBundles: () => Promise<CartBundle[]>;
  removeBundle: (id: string) => Promise<void>;
}

const STORAGE_KEY = 'ticketify_cart';
const BUNDLES_KEY = 'ticketify_bundles';
const MAX_QTY = 4;

const CartContext = createContext<CartContextType | undefined>(undefined);

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);

  // Load from AsyncStorage on mount
  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw) setItems(JSON.parse(raw));
      } catch {
        // ignore
      }
      setHydrated(true);
    })();
  }, []);

  // Persist on change
  useEffect(() => {
    if (!hydrated) return;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items, hydrated]);

  const addItem = useCallback((item: CartItem) => {
    setItems(prev => {
      const idx = prev.findIndex(
        i => i.eventId === item.eventId && i.ticketTypeId === item.ticketTypeId
      );
      if (idx >= 0) {
        const updated = [...prev];
        updated[idx] = {
          ...updated[idx],
          quantity: Math.min(updated[idx].quantity + item.quantity, MAX_QTY),
        };
        return updated;
      }
      return [...prev, { ...item, quantity: Math.min(item.quantity, MAX_QTY) }];
    });
  }, []);

  const removeItem = useCallback((eventId: string, ticketTypeId: string) => {
    setItems(prev => prev.filter(
      i => !(i.eventId === eventId && i.ticketTypeId === ticketTypeId)
    ));
  }, []);

  const updateQuantity = useCallback((eventId: string, ticketTypeId: string, qty: number) => {
    if (qty < 1 || qty > MAX_QTY) return;
    setItems(prev =>
      prev.map(i =>
        i.eventId === eventId && i.ticketTypeId === ticketTypeId
          ? { ...i, quantity: qty }
          : i
      )
    );
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const getItemCount = useCallback(() => {
    return items.reduce((sum, i) => sum + i.quantity, 0);
  }, [items]);

  const getTotal = useCallback(() => {
    return items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  }, [items]);

  const saveBundle = useCallback(async (orderIds: string[], cartItems: CartItem[]): Promise<string> => {
    const id = generateId();
    const bundle: CartBundle = {
      id,
      orderIds,
      totalAmount: cartItems.reduce((s, i) => s + i.price * i.quantity, 0),
      createdAt: new Date().toISOString(),
      items: cartItems.map(i => ({
        eventTitle: i.eventTitle,
        ticketTypeName: i.ticketTypeName,
        ticketTypeDescription: i.ticketTypeDescription,
        quantity: i.quantity,
        price: i.price,
      })),
    };
    try {
      const raw = await AsyncStorage.getItem(BUNDLES_KEY);
      const bundles: CartBundle[] = raw ? JSON.parse(raw) : [];
      bundles.unshift(bundle);
      await AsyncStorage.setItem(BUNDLES_KEY, JSON.stringify(bundles));
    } catch {
      // ignore
    }
    return id;
  }, []);

  const getBundles = useCallback(async (): Promise<CartBundle[]> => {
    try {
      const raw = await AsyncStorage.getItem(BUNDLES_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }, []);

  const removeBundle = useCallback(async (id: string) => {
    try {
      const raw = await AsyncStorage.getItem(BUNDLES_KEY);
      const bundles: CartBundle[] = raw ? JSON.parse(raw) : [];
      await AsyncStorage.setItem(BUNDLES_KEY, JSON.stringify(bundles.filter(b => b.id !== id)));
    } catch {
      // ignore
    }
  }, []);

  return (
    <CartContext.Provider value={{ items, addItem, removeItem, updateQuantity, clearCart, getItemCount, getTotal, saveBundle, getBundles, removeBundle }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error('useCart deve ser usado dentro de um CartProvider');
  }
  return context;
}
