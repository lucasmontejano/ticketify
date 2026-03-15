import { renderHook, act } from '@testing-library/react';
import { describe, it, expect, beforeEach } from 'vitest';
import { CartProvider, useCart, type CartItem } from '@/contexts/CartContext';
import type { ReactNode } from 'react';

const wrapper = ({ children }: { children: ReactNode }) => (
  <CartProvider>{children}</CartProvider>
);

const makeItem = (overrides?: Partial<CartItem>): CartItem => ({
  eventId: 'evt-1',
  eventTitle: 'Show Teste',
  eventDate: '2026-06-01T20:00:00Z',
  ticketTypeId: 'tt-1',
  ticketTypeName: 'Pista',
  price: 50,
  quantity: 1,
  ...overrides,
});

describe('CartContext', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('starts with empty cart', () => {
    const { result } = renderHook(() => useCart(), { wrapper });
    expect(result.current.items).toEqual([]);
    expect(result.current.getItemCount()).toBe(0);
    expect(result.current.getTotal()).toBe(0);
  });

  it('adds an item to cart', () => {
    const { result } = renderHook(() => useCart(), { wrapper });

    act(() => {
      result.current.addItem(makeItem());
    });

    expect(result.current.items).toHaveLength(1);
    expect(result.current.items[0].eventTitle).toBe('Show Teste');
    expect(result.current.getItemCount()).toBe(1);
    expect(result.current.getTotal()).toBe(50);
  });

  it('increments quantity when adding same item', () => {
    const { result } = renderHook(() => useCart(), { wrapper });

    act(() => {
      result.current.addItem(makeItem({ quantity: 2 }));
    });
    act(() => {
      result.current.addItem(makeItem({ quantity: 1 }));
    });

    expect(result.current.items).toHaveLength(1);
    expect(result.current.items[0].quantity).toBe(3);
    expect(result.current.getItemCount()).toBe(3);
  });

  it('caps quantity at 4 (MAX_QTY)', () => {
    const { result } = renderHook(() => useCart(), { wrapper });

    act(() => {
      result.current.addItem(makeItem({ quantity: 3 }));
    });
    act(() => {
      result.current.addItem(makeItem({ quantity: 3 }));
    });

    expect(result.current.items[0].quantity).toBe(4);
  });

  it('removes an item', () => {
    const { result } = renderHook(() => useCart(), { wrapper });

    act(() => {
      result.current.addItem(makeItem());
    });
    act(() => {
      result.current.removeItem('evt-1', 'tt-1');
    });

    expect(result.current.items).toHaveLength(0);
  });

  it('updates quantity', () => {
    const { result } = renderHook(() => useCart(), { wrapper });

    act(() => {
      result.current.addItem(makeItem());
    });
    act(() => {
      result.current.updateQuantity('evt-1', 'tt-1', 3);
    });

    expect(result.current.items[0].quantity).toBe(3);
    expect(result.current.getTotal()).toBe(150);
  });

  it('rejects invalid quantity updates', () => {
    const { result } = renderHook(() => useCart(), { wrapper });

    act(() => {
      result.current.addItem(makeItem({ quantity: 2 }));
    });
    act(() => {
      result.current.updateQuantity('evt-1', 'tt-1', 0);
    });

    expect(result.current.items[0].quantity).toBe(2); // Unchanged
  });

  it('clears cart', () => {
    const { result } = renderHook(() => useCart(), { wrapper });

    act(() => {
      result.current.addItem(makeItem());
      result.current.addItem(makeItem({ ticketTypeId: 'tt-2', ticketTypeName: 'VIP', price: 100 }));
    });
    act(() => {
      result.current.clearCart();
    });

    expect(result.current.items).toHaveLength(0);
    expect(result.current.getTotal()).toBe(0);
  });

  it('calculates total with multiple items', () => {
    const { result } = renderHook(() => useCart(), { wrapper });

    act(() => {
      result.current.addItem(makeItem({ quantity: 2, price: 50 }));
      result.current.addItem(makeItem({ ticketTypeId: 'tt-2', ticketTypeName: 'VIP', price: 100, quantity: 1 }));
    });

    expect(result.current.getItemCount()).toBe(3);
    expect(result.current.getTotal()).toBe(200); // 2*50 + 1*100
  });

  it('throws when used outside provider', () => {
    expect(() => {
      renderHook(() => useCart());
    }).toThrow('useCart deve ser usado dentro de um CartProvider');
  });
});
