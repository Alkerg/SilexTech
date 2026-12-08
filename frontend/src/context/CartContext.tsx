import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { useAuth } from './AuthContext';
import * as api from '../services/api';
import type { PedidoConItems } from '../types/database';

export type ItemCarrito = api.CartItem;

interface GuestItem {
  product_id: number;
  quantity: number;
}

interface CartContextValue {
  items: ItemCarrito[];
  totalItems: number;
  subtotal: number;
  envio: number;
  envioGratisDesde: number;
  total: number;
  cargando: boolean;
  error: string | null;
  agregar: (id_producto: number, cantidad?: number) => Promise<void>;
  actualizarCantidad: (id_producto: number, cantidad: number) => Promise<void>;
  eliminar: (id_producto: number) => Promise<void>;
  finalizarCompra: () => Promise<PedidoConItems | null>;
  recargar: () => Promise<void>;
}

const CLAVE_INVITADO = 'silextech_guest_cart';

const CARRITO_VACIO: api.CartResponse = {
  items: [],
  total_items: 0,
  subtotal: 0,
  envio: 0,
  envio_gratis_desde: 100,
  total: 0,
};

function leerInvitado(): GuestItem[] {
  try {
    const raw = localStorage.getItem(CLAVE_INVITADO);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed)
      ? parsed.filter((i) => Number.isInteger(i?.product_id) && i.product_id > 0 && Number.isInteger(i?.quantity) && i.quantity > 0)
      : [];
  } catch {
    return [];
  }
}

function guardarInvitado(items: GuestItem[]) {
  if (items.length === 0) localStorage.removeItem(CLAVE_INVITADO);
  else localStorage.setItem(CLAVE_INVITADO, JSON.stringify(items));
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const { user, abrirModal } = useAuth();
  const [cart, setCart] = useState<api.CartResponse>(CARRITO_VACIO);
  const [guestItems, setGuestItems] = useState<GuestItem[]>(leerInvitado);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const recargar = useCallback(async () => {
    if (!user) {
      setCart(CARRITO_VACIO);
      setError(null);
      return;
    }
    setCargando(true);
    setError(null);
    try {
      const pendientes = leerInvitado();
      if (pendientes.length > 0) {
        const fusionado = await api.mergeCart(pendientes);
        guardarInvitado([]);
        setGuestItems([]);
        setCart(fusionado);
      } else {
        setCart(await api.getCart());
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo cargar el carrito');
    } finally {
      setCargando(false);
    }
  }, [user]);

  useEffect(() => {
    void recargar();
  }, [recargar]);

  const agregar = useCallback(
    async (id_producto: number, cantidad = 1) => {
      if (!user) {
        setGuestItems((actual) => {
          const existe = actual.some((i) => i.product_id === id_producto);
          const siguiente = existe
            ? actual.map((i) =>
                i.product_id === id_producto ? { ...i, quantity: Math.min(i.quantity + cantidad, 99) } : i
              )
            : [...actual, { product_id: id_producto, quantity: Math.min(cantidad, 99) }];
          guardarInvitado(siguiente);
          return siguiente;
        });
        return;
      }
      setError(null);
      try {
        setCart(await api.addCartItem(id_producto, cantidad));
      } catch (err) {
        setError(err instanceof Error ? err.message : 'No se pudo agregar el producto al carrito');
      }
    },
    [user]
  );

  const actualizarCantidad = useCallback(async (id_producto: number, cantidad: number) => {
    setError(null);
    try {
      setCart(await api.updateCartItem(id_producto, cantidad));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo actualizar la cantidad');
    }
  }, []);

  const eliminar = useCallback(async (id_producto: number) => {
    setError(null);
    try {
      setCart(await api.removeCartItem(id_producto));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo eliminar el producto');
    }
  }, []);

  const finalizarCompra = useCallback(async (): Promise<PedidoConItems | null> => {
    if (!user) {
      abrirModal('login');
      return null;
    }
    if (cart.items.length === 0) return null;

    setError(null);
    try {
      const pedido = await api.crearPedido(
        cart.items.map((item) => ({ id_producto: item.product_id, cantidad: item.quantity }))
      );
      setCart(await api.clearCart());
      return pedido;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo finalizar la compra');
      return null;
    }
  }, [user, abrirModal, cart.items]);

  const totalItems = user ? cart.total_items : guestItems.reduce((acc, i) => acc + i.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        items: cart.items,
        totalItems,
        subtotal: cart.subtotal,
        envio: cart.envio,
        envioGratisDesde: cart.envio_gratis_desde,
        total: cart.total,
        cargando,
        error,
        agregar,
        actualizarCantidad,
        eliminar,
        finalizarCompra,
        recargar,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart debe usarse dentro de CartProvider');
  return ctx;
}
