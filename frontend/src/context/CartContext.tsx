import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { isAxiosError } from 'axios';
import { useAuth } from './AuthContext';
import * as api from '../services/api';
import ToastStack, { type ToastItem } from '../shared/Toast/Toast';
import type { PedidoConItems, ProductoConCategoria } from '../types/database';

export type ItemCarrito = api.CartItem;

export interface ErrorStockItem {
  id_producto: number;
  titulo: string;
  disponible: number;
  solicitado: number;
}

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
  erroresStock: ErrorStockItem[];
  agregar: (id_producto: number, cantidad?: number) => Promise<void>;
  actualizarCantidad: (id_producto: number, cantidad: number) => Promise<void>;
  eliminar: (id_producto: number) => Promise<void>;
  finalizarCompra: () => Promise<PedidoConItems | null>;
  recargar: () => Promise<void>;
}

const CLAVE_INVITADO = 'silextech_guest_cart';
const MAX_TOASTS = 4;
const SHIPPING_DEFAULT: api.ShippingConfig = { flatRate: 9.99, freeFrom: 100 };

const redondear = (n: number) => Math.round(n * 100) / 100;

const carritoVacio = (freeFrom = SHIPPING_DEFAULT.freeFrom): api.CartResponse => ({
  items: [],
  total_items: 0,
  subtotal: 0,
  envio: 0,
  envio_gratis_desde: freeFrom,
  total: 0,
});

function leerInvitado(): GuestItem[] {
  try {
    const raw = localStorage.getItem(CLAVE_INVITADO);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed)
      ? parsed.filter(
          (i) => Number.isInteger(i?.product_id) && i.product_id > 0 && Number.isInteger(i?.quantity) && i.quantity > 0
        )
      : [];
  } catch {
    return [];
  }
}

function guardarInvitado(items: GuestItem[]) {
  if (items.length === 0) localStorage.removeItem(CLAVE_INVITADO);
  else localStorage.setItem(CLAVE_INVITADO, JSON.stringify(items));
}

function construirCarritoInvitado(
  guestItems: GuestItem[],
  catalogo: Map<number, ProductoConCategoria>,
  shipping: api.ShippingConfig
): api.CartResponse {
  const items: ItemCarrito[] = [];
  for (const g of guestItems) {
    const prod = catalogo.get(g.product_id);
    if (!prod) continue;
    const en_oferta = Boolean(prod.en_oferta) && prod.precio_oferta !== null && prod.precio_oferta < prod.precio;
    const precio_actual = en_oferta ? prod.precio_oferta! : prod.precio;
    const stock = prod.stock ?? 99;
    const quantity = Math.min(g.quantity, Math.max(stock, 1), 99);
    items.push({
      id: g.product_id,
      product_id: g.product_id,
      titulo: prod.titulo,
      imagen_url: prod.imagen_url,
      quantity,
      stock,
      precio: prod.precio,
      en_oferta,
      precio_oferta: prod.precio_oferta,
      precio_actual,
      subtotal: redondear(precio_actual * quantity),
    });
  }

  const total_items = items.reduce((acc, i) => acc + i.quantity, 0);
  const subtotal = redondear(items.reduce((acc, i) => acc + i.subtotal, 0));
  const envio = subtotal <= 0 || subtotal >= shipping.freeFrom ? 0 : shipping.flatRate;
  return {
    items,
    total_items,
    subtotal,
    envio,
    envio_gratis_desde: shipping.freeFrom,
    total: redondear(subtotal + envio),
  };
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const { user, abrirModal } = useAuth();
  const [shipping, setShipping] = useState<api.ShippingConfig>(SHIPPING_DEFAULT);
  const [cart, setCart] = useState<api.CartResponse>(() => carritoVacio());
  const [guestItems, setGuestItems] = useState<GuestItem[]>(leerInvitado);
  const [catalogo, setCatalogo] = useState<Map<number, ProductoConCategoria> | null>(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [erroresStock, setErroresStock] = useState<ErrorStockItem[]>([]);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextToastId = useRef(1);
  const toastTimers = useRef<Map<number, number>>(new Map());

  useEffect(() => {
    let activo = true;
    api
      .getShippingConfig()
      .then((cfg) => {
        if (activo) setShipping(cfg);
      })
      .catch(() => {});
    return () => {
      activo = false;
    };
  }, []);

  const cerrarToast = useCallback((id: number) => {
    const timer = toastTimers.current.get(id);
    if (timer !== undefined) {
      window.clearTimeout(timer);
      toastTimers.current.delete(id);
    }
    setToasts((actual) => actual.filter((t) => t.id !== id));
  }, []);

  const mostrarToast = useCallback(
    (message: string, variant: 'success' | 'error' = 'success') => {
      const id = nextToastId.current++;
      setToasts((actual) => {
        const siguientes = [...actual, { id, message, variant }];
        if (siguientes.length > MAX_TOASTS) {
          const descartados = siguientes.slice(0, siguientes.length - MAX_TOASTS);
          for (const d of descartados) {
            const timer = toastTimers.current.get(d.id);
            if (timer !== undefined) {
              window.clearTimeout(timer);
              toastTimers.current.delete(d.id);
            }
          }
          return siguientes.slice(-MAX_TOASTS);
        }
        return siguientes;
      });
      const timer = window.setTimeout(() => cerrarToast(id), 3000);
      toastTimers.current.set(id, timer);
    },
    [cerrarToast]
  );

  useEffect(() => {
    const timers = toastTimers.current;
    return () => {
      for (const timer of timers.values()) window.clearTimeout(timer);
      timers.clear();
    };
  }, []);

  // Hidrata precios y stock reales desde Postgres para el carrito de invitado.
  useEffect(() => {
    if (user || guestItems.length === 0 || catalogo !== null) return;
    let activo = true;
    setCargando(true);
    api
      .getProductos()
      .then((prods) => {
        if (activo) setCatalogo(new Map(prods.map((p) => [p.id, p])));
      })
      .catch(() => {})
      .finally(() => {
        if (activo) setCargando(false);
      });
    return () => {
      activo = false;
    };
  }, [user, guestItems.length, catalogo]);

  const recargar = useCallback(async () => {
    if (!user) {
      setCart(carritoVacio(shipping.freeFrom));
      setError(null);
      setErroresStock([]);
      return;
    }
    setCargando(true);
    setError(null);
    setErroresStock([]);
    try {
      const pendientes = leerInvitado();
      if (pendientes.length > 0) {
        const fusionado = await api.mergeCart(pendientes);
        guardarInvitado([]);
        setGuestItems([]);
        setCart(fusionado);
        if (fusionado.ajustes && fusionado.ajustes.length > 0) {
          mostrarToast('Algunos productos de tu carrito se ajustaron según el stock disponible.', 'error');
        }
      } else {
        setCart(await api.getCart());
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo cargar el carrito');
    } finally {
      setCargando(false);
    }
  }, [user, shipping.freeFrom, mostrarToast]);

  useEffect(() => {
    void recargar();
  }, [recargar]);

  const agregar = useCallback(
    async (id_producto: number, cantidad = 1) => {
      if (!user) {
        setGuestItems((actual) => {
          const stock = catalogo?.get(id_producto)?.stock;
          const limite = stock !== undefined ? Math.min(stock, 99) : 99;
          const existe = actual.some((i) => i.product_id === id_producto);
          const siguiente = existe
            ? actual.map((i) =>
                i.product_id === id_producto ? { ...i, quantity: Math.min(i.quantity + cantidad, limite) } : i
              )
            : [...actual, { product_id: id_producto, quantity: Math.min(cantidad, limite) }];
          guardarInvitado(siguiente);
          return siguiente;
        });
        mostrarToast('Producto añadido al carrito');
        return;
      }
      setError(null);
      try {
        setCart(await api.addCartItem(id_producto, cantidad));
        mostrarToast('Producto añadido al carrito');
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'No se pudo agregar el producto al carrito';
        setError(msg);
        mostrarToast(msg, 'error');
      }
    },
    [user, catalogo, mostrarToast]
  );

  const actualizarCantidad = useCallback(
    async (id_producto: number, cantidad: number) => {
      if (!user) {
        setGuestItems((actual) => {
          const stock = catalogo?.get(id_producto)?.stock;
          const limite = stock !== undefined ? Math.min(stock, 99) : 99;
          const clamped = Math.max(1, Math.min(cantidad, limite));
          const siguiente = actual.map((i) => (i.product_id === id_producto ? { ...i, quantity: clamped } : i));
          guardarInvitado(siguiente);
          return siguiente;
        });
        return;
      }
      setError(null);
      setErroresStock([]);
      try {
        setCart(await api.updateCartItem(id_producto, cantidad));
      } catch (err) {
        setError(err instanceof Error ? err.message : 'No se pudo actualizar la cantidad');
      }
    },
    [user, catalogo]
  );

  const eliminar = useCallback(
    async (id_producto: number) => {
      if (!user) {
        setGuestItems((actual) => {
          const siguiente = actual.filter((i) => i.product_id !== id_producto);
          guardarInvitado(siguiente);
          return siguiente;
        });
        return;
      }
      setError(null);
      setErroresStock([]);
      try {
        setCart(await api.removeCartItem(id_producto));
      } catch (err) {
        setError(err instanceof Error ? err.message : 'No se pudo eliminar el producto');
      }
    },
    [user]
  );

  const finalizarCompra = useCallback(async (): Promise<PedidoConItems | null> => {
    if (!user) {
      abrirModal('login');
      return null;
    }
    if (cart.items.length === 0) return null;

    setError(null);
    setErroresStock([]);
    try {
      const pedido = await api.crearPedido(
        cart.items.map((item) => ({ id_producto: item.product_id, cantidad: item.quantity }))
      );
      setCart(carritoVacio(shipping.freeFrom));
      return pedido;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'No se pudo finalizar la compra';
      setError(msg);
      mostrarToast(msg, 'error');
      if (isAxiosError(err) && err.response?.status === 409 && Array.isArray(err.response.data?.productos)) {
        setErroresStock(
          err.response.data.productos.map((p: Record<string, unknown>) => ({
            id_producto: Number(p.id_producto),
            titulo: String(p.titulo ?? ''),
            disponible: Number(p.disponible),
            solicitado: Number(p.solicitado),
          }))
        );
        // Refresca el carrito desde BD para actualizar el stock real mostrado en pantalla.
        api.getCart().then(setCart).catch(() => {});
      }
      return null;
    }
  }, [user, abrirModal, cart.items, mostrarToast, shipping.freeFrom]);

  const activo = user
    ? cart
    : catalogo
      ? construirCarritoInvitado(guestItems, catalogo, shipping)
      : { ...carritoVacio(shipping.freeFrom), total_items: guestItems.reduce((acc, i) => acc + i.quantity, 0) };

  return (
    <CartContext.Provider
      value={{
        items: activo.items,
        totalItems: activo.total_items,
        subtotal: activo.subtotal,
        envio: activo.envio,
        envioGratisDesde: activo.envio_gratis_desde,
        total: activo.total,
        cargando,
        error,
        erroresStock,
        agregar,
        actualizarCantidad,
        eliminar,
        finalizarCompra,
        recargar,
      }}
    >
      {children}
      <ToastStack toasts={toasts} onClose={cerrarToast} />
    </CartContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart debe usarse dentro de CartProvider');
  return ctx;
}
