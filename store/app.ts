'use client'
import { create } from 'zustand'
import type { Store, Product, Order } from '@/types'

interface CartItem extends Product {
  qty: number
}

interface AppState {
  store: Store | null
  products: Product[]
  orders: Order[]
  cart: CartItem[]
  setStore: (store: Store | null) => void
  setProducts: (products: Product[]) => void
  setOrders: (orders: Order[]) => void
  addProduct: (product: Product) => void
  updateProduct: (product: Product) => void
  removeProduct: (id: string) => void
  addOrder: (order: Order) => void
  // Cart actions
  addToCart: (product: Product) => void
  updateCartQty: (id: string, delta: number) => void
  clearCart: () => void
}

export const useAppStore = create<AppState>((set) => ({
  store: null,
  products: [],
  orders: [],
  cart: [],

  setStore: (store) => set({ store }),
  setProducts: (products) => set({ products }),
  setOrders: (orders) => set({ orders }),

  addProduct: (product) =>
    set((s) => ({ products: [product, ...s.products] })),

  updateProduct: (product) =>
    set((s) => ({ products: s.products.map((p) => (p.id === product.id ? product : p)) })),

  removeProduct: (id) =>
    set((s) => ({ products: s.products.filter((p) => p.id !== id) })),

  addOrder: (order) =>
    set((s) => ({ orders: [order, ...s.orders] })),

  addToCart: (product) =>
    set((s) => {
      const existing = s.cart.find((i) => i.id === product.id)
      if (existing) {
        return { cart: s.cart.map((i) => i.id === product.id ? { ...i, qty: i.qty + 1 } : i) }
      }
      return { cart: [...s.cart, { ...product, qty: 1 }] }
    }),

  updateCartQty: (id, delta) =>
    set((s) => ({
      cart: s.cart
        .map((i) => i.id === id ? { ...i, qty: i.qty + delta } : i)
        .filter((i) => i.qty > 0),
    })),

  clearCart: () => set({ cart: [] }),
}))
