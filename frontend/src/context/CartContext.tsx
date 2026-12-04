import { createContext, useContext, useState, type ReactNode } from 'react';

export interface ItemCarrito {
  id_producto: number;
  cantidad: number;
}

interface CartContextValue {
  items: ItemCarrito[];
  totalItems: number;
  agregar: (id_producto: number, cantidad?: number) => void;
}

const CLAVE = 'silextech_carrito';

const CartContext = createContext<CartContextValue | null>(null);

function leerCarrito(): ItemCarrito[] {
  try {
    localStorage.removeItem(CLAVE);
    return JSON.parse(sessionStorage.getItem(CLAVE) || '[]');
  } catch {
    return [];
  }
}

// Carrito temporal por sesión de pestaña. La sincronización con carritos/carrito_item queda pendiente.
export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ItemCarrito[]>(leerCarrito);

  const agregar = (id_producto: number, cantidad = 1) => {
    setItems((actual) => {
      const existe = actual.some((i) => i.id_producto === id_producto);
      const nuevo = existe
        ? actual.map((i) => (i.id_producto === id_producto ? { ...i, cantidad: i.cantidad + cantidad } : i))
        : [...actual, { id_producto, cantidad }];
      sessionStorage.setItem(CLAVE, JSON.stringify(nuevo));
      return nuevo;
    });
  };

  const totalItems = items.reduce((suma, i) => suma + i.cantidad, 0);

  return <CartContext.Provider value={{ items, totalItems, agregar }}>{children}</CartContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart debe usarse dentro de CartProvider');
  return ctx;
}
