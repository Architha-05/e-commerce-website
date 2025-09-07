import React, { createContext, useContext, useReducer, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export interface Product {
  id: string;
  name: string;
  price: number;
  image: string;
  category: string;
  description: string;
  rating: number;
  stock: number;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

interface CartState {
  items: CartItem[];
  total: number;
}

type CartAction =
  | { type: 'ADD_TO_CART'; payload: Product }
  | { type: 'REMOVE_FROM_CART'; payload: string }
  | { type: 'UPDATE_QUANTITY'; payload: { id: string; quantity: number } }
  | { type: 'CLEAR_CART' }
  | { type: 'LOAD_CART'; payload: CartItem[] };

const cartReducer = (state: CartState, action: CartAction): CartState => {
  switch (action.type) {
    case 'ADD_TO_CART': {
      const existingItem = state.items.find(item => item.product.id === action.payload.id);
      if (existingItem) {
        const updatedItems = state.items.map(item =>
          item.product.id === action.payload.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
        const total = updatedItems.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
        return { items: updatedItems, total };
      } else {
        const newItems = [...state.items, { product: action.payload, quantity: 1 }];
        const total = newItems.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
        return { items: newItems, total };
      }
    }
    case 'REMOVE_FROM_CART': {
      const newItems = state.items.filter(item => item.product.id !== action.payload);
      const total = newItems.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
      return { items: newItems, total };
    }
    case 'UPDATE_QUANTITY': {
      const updatedItems = state.items.map(item =>
        item.product.id === action.payload.id
          ? { ...item, quantity: action.payload.quantity }
          : item
      ).filter(item => item.quantity > 0);
      const total = updatedItems.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
      return { items: updatedItems, total };
    }
    case 'CLEAR_CART':
      return { items: [], total: 0 };
    case 'LOAD_CART': {
      const total = action.payload.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
      return { items: action.payload, total };
    }
    default:
      return state;
  }
};

interface CartContextType {
  state: CartState;
  addToCart: (product: Product) => void;
  removeFromCart: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, dispatch] = useReducer(cartReducer, { items: [], total: 0 });
  const { user } = useAuth();

  // Load cart data
  useEffect(() => {
    const loadCart = async () => {
      if (user) {
        // Load from Supabase for authenticated users
        const { data, error } = await supabase
          .from('cart_items')
          .select(`
            id,
            quantity,
            products (
              id,
              name,
              price,
              image_url,
              description,
              rating,
              stock_quantity,
              categories (name)
            )
          `)
          .eq('user_id', user.id);

        if (data && !error) {
          const cartItems: CartItem[] = data.map(item => ({
            product: {
              id: item.products.id,
              name: item.products.name,
              price: Number(item.products.price),
              image: item.products.image_url || '',
              category: item.products.categories?.name || '',
              description: item.products.description || '',
              rating: Number(item.products.rating || 0),
              stock: item.products.stock_quantity || 0,
            },
            quantity: item.quantity,
          }));
          dispatch({ type: 'LOAD_CART', payload: cartItems });
        }
      } else {
        // Load from localStorage for guests
        const savedCart = localStorage.getItem('cart');
        if (savedCart) {
          try {
            const cartItems = JSON.parse(savedCart);
            dispatch({ type: 'LOAD_CART', payload: cartItems });
          } catch (error) {
            console.error('Error loading cart from localStorage:', error);
          }
        }
      }
    };

    loadCart();
  }, [user]);

  // Save cart changes
  useEffect(() => {
    const saveCart = async () => {
      if (user) {
        // Save to Supabase for authenticated users
        for (const item of state.items) {
          await supabase
            .from('cart_items')
            .upsert({
              user_id: user.id,
              product_id: item.product.id,
              quantity: item.quantity,
            });
        }
      } else {
        // Save to localStorage for guests
        localStorage.setItem('cart', JSON.stringify(state.items));
      }
    };

    if (state.items.length > 0) {
      saveCart();
    }
  }, [state.items, user]);

  const addToCart = async (product: Product) => {
    dispatch({ type: 'ADD_TO_CART', payload: product });
    
    if (user) {
      await supabase
        .from('cart_items')
        .upsert({
          user_id: user.id,
          product_id: product.id,
          quantity: 1,
        });
    }
  };

  const removeFromCart = async (productId: string) => {
    dispatch({ type: 'REMOVE_FROM_CART', payload: productId });
    
    if (user) {
      await supabase
        .from('cart_items')
        .delete()
        .eq('user_id', user.id)
        .eq('product_id', productId);
    }
  };

  const updateQuantity = async (productId: string, quantity: number) => {
    dispatch({ type: 'UPDATE_QUANTITY', payload: { id: productId, quantity } });
    
    if (user) {
      if (quantity > 0) {
        await supabase
          .from('cart_items')
          .upsert({
            user_id: user.id,
            product_id: productId,
            quantity,
          });
      } else {
        await supabase
          .from('cart_items')
          .delete()
          .eq('user_id', user.id)
          .eq('product_id', productId);
      }
    }
  };

  const clearCart = async () => {
    dispatch({ type: 'CLEAR_CART' });
    
    if (user) {
      await supabase
        .from('cart_items')
        .delete()
        .eq('user_id', user.id);
    }
  };

  return (
    <CartContext.Provider value={{ state, addToCart, removeFromCart, updateQuantity, clearCart }}>
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};