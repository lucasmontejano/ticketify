'use client';

import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from 'react';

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
  saveBundle: (orderIds: string[], cartItems: CartItem[]) => string;
  getBundles: () => CartBundle[];
  removeBundle: (id: string) => void;
}

const STORAGE_KEY = 'ticketify_cart';
const BUNDLES_KEY = 'ticketify_bundles';
const MAX_QTY = 4;

const CartContext = createContext<CartContextType | undefined>(undefined);

function loadCart(): CartItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveCart(items: CartItem[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
}

function loadBundles(): CartBundle[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(BUNDLES_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveBundles(bundles: CartBundle[]) {
  localStorage.setItem(BUNDLES_KEY, JSON.stringify(bundles));
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);

  // Hydrate from localStorage after mount (SSR guard)
  useEffect(() => {
    setItems(loadCart());
  }, []);

  // Persist whenever items change (skip initial empty render)
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => {
    if (!hydrated) {
      setHydrated(true);
      return;
    }
    saveCart(items);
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

  const saveBundle = useCallback((orderIds: string[], cartItems: CartItem[]): string => {
    const id = crypto.randomUUID();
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
    const bundles = loadBundles();
    bundles.unshift(bundle);
    saveBundles(bundles);
    return id;
  }, []);

  const getBundles = useCallback((): CartBundle[] => {
    return loadBundles();
  }, []);

  const removeBundle = useCallback((id: string) => {
    const bundles = loadBundles().filter(b => b.id !== id);
    saveBundles(bundles);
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
