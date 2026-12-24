import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import type { Book } from "./data/books";

type CartItem = { book: Book; quantity: number };
type CartContextValue = {
  items: CartItem[];
  count: number;
  subtotal: number;
  add: (book: Book) => void;
  remove: (slug: string) => void;
  decrease: (slug: string) => void;
  clear: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const add = (book: Book) => setItems(current => {
    const found = current.find(item => item.book.slug === book.slug);
    if (found) return current.map(item => item.book.slug === book.slug ? { ...item, quantity: Math.min(item.quantity + 1, book.stock) } : item);
    return [...current, { book, quantity: 1 }];
  });
  const remove = (slug: string) => setItems(current => current.filter(item => item.book.slug !== slug));
  const decrease = (slug: string) => setItems(current => current.flatMap(item => item.book.slug === slug ? (item.quantity > 1 ? [{ ...item, quantity: item.quantity - 1 }] : []) : [item]));
  const clear = () => setItems([]);
  const value = useMemo(() => ({ items, count: items.reduce((sum, item) => sum + item.quantity, 0), subtotal: items.reduce((sum, item) => sum + item.book.price * item.quantity, 0), add, remove, decrease, clear }), [items]);
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart must be used inside CartProvider");
  return context;
}
