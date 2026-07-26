'use client';
import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { cart as cartApi } from '../lib/api';
import { useAuth } from './AuthContext';
import toast from 'react-hot-toast';

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [subtotal, setSubtotal] = useState(0);
  const [loading, setLoading] = useState(false);

  const fetchCart = useCallback(async () => {
    if (!user) { setItems([]); setSubtotal(0); return; }
    setLoading(true);
    try {
      const { data } = await cartApi.get();
      const nextItems = Array.isArray(data?.items) ? data.items : [];
      const nextSubtotal = Number.parseFloat(data?.subtotal);
      setItems(nextItems);
      setSubtotal(Number.isFinite(nextSubtotal) ? nextSubtotal : 0);
    } catch {
      setItems([]);
      setSubtotal(0);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => { fetchCart(); }, [fetchCart]);

  const addToCart = async (productId, quantity = 1) => {
    try {
      await cartApi.add(productId, quantity);
      toast.success('Added to cart!');
      fetchCart();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to add to cart');
    }
  };

  const updateItem = async (id, quantity) => {
    try {
      await cartApi.update(id, quantity);
      fetchCart();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to update cart');
    }
  };

  const removeItem = async (id) => {
    try {
      await cartApi.remove(id);
      toast.success('Item removed');
      fetchCart();
    } catch {}
  };

  const clearCart = async () => {
    try {
      await cartApi.clear();
      setItems([]);
      setSubtotal(0);
    } catch {}
  };

  return (
    <CartContext.Provider value={{
      items, subtotal, loading, count: items.length,
      addToCart, updateItem, removeItem, clearCart, fetchCart
    }}>
      {children}
    </CartContext.Provider>
  );
}

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
};
