import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export interface CartItem {
  slug: string;
  name: string;
  price: string;
}

interface CartState {
  items: CartItem[];
  addItem: (item: CartItem) => void;
  removeItem: (slug: string) => void;
  clearCart: () => void;
  hasItem: (slug: string) => boolean;
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      addItem: (item) =>
        set((state) => {
          if (state.items.some((entry) => entry.slug === item.slug)) {
            return state;
          }
          return { items: [...state.items, item] };
        }),
      removeItem: (slug) =>
        set((state) => ({
          items: state.items.filter((item) => item.slug !== slug),
        })),
      clearCart: () => set({ items: [] }),
      hasItem: (slug) => get().items.some((item) => item.slug === slug),
    }),
    {
      name: 'saas-marketplace-cart',
      storage: createJSONStorage(() => localStorage),
    },
  ),
);

export function getCartCount(): number {
  return useCartStore.getState().items.length;
}
