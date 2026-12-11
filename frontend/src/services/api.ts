import { isAxiosError } from 'axios';
import apiClient from './client';
import type { Banner, Categoria, Marca, PedidoConItems, ProductoConCategoria, Usuario } from '../types/database';

const aNumero = (valor: unknown): number => Number(valor);

export const getCategorias = async (): Promise<Categoria[]> => {
  const { data } = await apiClient.get<Categoria[]>('/categorias');
  return data.map((c) => ({
    ...c,
    id_categoria: aNumero(c.id_categoria),
    subcategorias: Array.isArray(c.subcategorias)
      ? c.subcategorias.map((s) => ({
          ...s,
          id_subcategoria: aNumero(s.id_subcategoria),
        }))
      : [],
  }));
};

const aNumeroONull = (valor: unknown): number | null =>
  valor === null || valor === undefined ? null : aNumero(valor);

// La API (pg) devuelve BIGINT y NUMERIC como string: se normalizan a number.
const normalizarProducto = (p: ProductoConCategoria): ProductoConCategoria => ({
  ...p,
  id: aNumero(p.id),
  id_categoria: aNumeroONull(p.id_categoria),
  id_subcategoria: aNumeroONull(p.id_subcategoria),
  marca_id: aNumeroONull(p.marca_id),
  marca_nombre: p.marca_nombre ?? null,
  precio: aNumero(p.precio),
  en_oferta: Boolean(p.en_oferta),
  precio_oferta: aNumeroONull(p.precio_oferta),
  en_carrusel: Boolean(p.en_carrusel),
  orden_carrusel: p.orden_carrusel === undefined || p.orden_carrusel === null ? 0 : aNumero(p.orden_carrusel),
  activo: p.activo === undefined ? true : Boolean(p.activo),
  stock: p.stock === undefined || p.stock === null ? undefined : aNumero(p.stock),
});

export const getProductos = async (): Promise<ProductoConCategoria[]> => {
  const { data } = await apiClient.get<ProductoConCategoria[]>('/productos');
  return data.map(normalizarProducto);
};

export const getBanners = async (): Promise<Banner[]> => {
  const { data } = await apiClient.get<Banner[]>('/banners');
  return data.map((b) => ({
    ...b,
    id: aNumero(b.id),
    orden: aNumero(b.orden),
    activo: Boolean(b.activo),
  }));
};

export type OrdenBusqueda = 'relevancia' | 'precio_asc' | 'precio_desc';

export interface FiltrosBusqueda {
  q?: string;
  categoria?: number | null;
  subcategoria?: number | null;
  marcas?: number[];
  precioMin?: number | null;
  precioMax?: number | null;
  orden?: OrdenBusqueda;
  pagina?: number;
  limite?: number;
}

export interface FacetaCategoria {
  id_categoria: number;
  nombre: string;
  count: number;
}

export interface FacetaMarca {
  id_marca: number;
  nombre: string;
  count: number;
}

export interface ResultadoBusqueda {
  items: ProductoConCategoria[];
  total: number;
  pagina: number;
  limite: number;
  totalPaginas: number;
  facetas: {
    categorias: FacetaCategoria[];
    marcas: FacetaMarca[];
  };
}

/** Búsqueda paginada con filtros, resuelta en el backend (GET /productos/buscar). */
export const buscarProductos = async (
  filtros: FiltrosBusqueda,
  { signal }: { signal?: AbortSignal } = {}
): Promise<ResultadoBusqueda> => {
  const params: Record<string, string> = {};
  if (filtros.q?.trim()) params.q = filtros.q.trim();
  if (filtros.categoria) params.categoria = String(filtros.categoria);
  if (filtros.subcategoria) params.subcategoria = String(filtros.subcategoria);
  if (filtros.marcas?.length) params.marcas = filtros.marcas.join(',');
  if (filtros.precioMin != null) params.precio_min = String(filtros.precioMin);
  if (filtros.precioMax != null) params.precio_max = String(filtros.precioMax);
  if (filtros.orden && filtros.orden !== 'relevancia') params.orden = filtros.orden;
  if (filtros.pagina && filtros.pagina > 1) params.pagina = String(filtros.pagina);
  if (filtros.limite) params.limite = String(filtros.limite);

  const { data } = await apiClient.get<ResultadoBusqueda>('/productos/buscar', { params, signal });
  return {
    ...data,
    items: data.items.map(normalizarProducto),
    facetas: {
      categorias: data.facetas.categorias.map((c) => ({ ...c, id_categoria: aNumero(c.id_categoria) })),
      marcas: data.facetas.marcas.map((m) => ({ ...m, id_marca: aNumero(m.id_marca) })),
    },
  };
};

/** Devuelve el producto o `null` si no existe (la API responde 404 o 400). */
export const getProductoPorId = async (id: number | string): Promise<ProductoConCategoria | null> => {
  try {
    const { data } = await apiClient.get<ProductoConCategoria>(`/productos/${encodeURIComponent(id)}`);
    return normalizarProducto(data);
  } catch (err) {
    if (isAxiosError(err) && (err.response?.status === 404 || err.response?.status === 400)) {
      return null;
    }
    throw err;
  }
};

// --- Pedidos (requieren sesión) ---

const normalizarPedido = (p: PedidoConItems): PedidoConItems => ({
  ...p,
  id_pedido: aNumero(p.id_pedido),
  id_usuario: aNumeroONull(p.id_usuario),
  total: aNumero(p.total),
  articulos: (p.articulos ?? []).map((a) => ({
    ...a,
    id_item: aNumero(a.id_item),
    id_pedido: aNumeroONull(a.id_pedido),
    id_producto: aNumeroONull(a.id_producto),
    cantidad: aNumero(a.cantidad),
    precio_unitario: aNumero(a.precio_unitario),
    subtotal: aNumero(a.subtotal),
  })),
});

/** Pedidos del usuario autenticado, del más reciente al más antiguo. */
export const getMisPedidos = async (): Promise<PedidoConItems[]> => {
  const { data } = await apiClient.get<PedidoConItems[]>('/pedidos');
  return data.map(normalizarPedido);
};

export const getPedido = async (id: number | string): Promise<PedidoConItems> => {
  const { data } = await apiClient.get<PedidoConItems>(`/pedidos/${encodeURIComponent(id)}`);
  return normalizarPedido(data);
};

export interface ItemPedidoNuevo {
  id_producto: number;
  cantidad: number;
}

/**
 * Crea un pedido "pendiente". El backend calcula precios y total y descuenta stock;
 * responde 404 si un producto no existe y 409 si falta stock.
 */
export const crearPedido = async (items: ItemPedidoNuevo[]): Promise<PedidoConItems> => {
  const { data } = await apiClient.post<PedidoConItems>('/pedidos', { items });
  return normalizarPedido(data);
};

// --- Autenticación ---

export interface SesionResponse {
  user: Usuario;
  token: string;
}

export interface RegistroData {
  nombre: string;
  apellido: string;
  email: string;
  password: string;
}

export interface ActualizarPerfilData {
  nombre: string;
  apellido?: string;
  email: string;
  telefono?: string;
  password?: string;
}

export const login = async (email: string, password: string): Promise<SesionResponse> => {
  const { data } = await apiClient.post<SesionResponse>('/auth/login', { email, password });
  return data;
};

export const registrar = async (regData: RegistroData): Promise<SesionResponse> => {
  const { data } = await apiClient.post<SesionResponse>('/auth/register', regData);
  return data;
};

export const loginConGoogle = async (credential: string): Promise<SesionResponse> => {
  const { data } = await apiClient.post<SesionResponse>('/auth/google', { credential });
  return data;
};

export const getMe = async (): Promise<Usuario> => {
  const { data } = await apiClient.get<{ user: Usuario }>('/auth/me');
  return data.user;
};

export const actualizarPerfil = async (perfilData: ActualizarPerfilData): Promise<SesionResponse> => {
  const { data } = await apiClient.put<SesionResponse>('/auth/me', perfilData);
  return data;
};

// --- Carrito (requiere sesión) ---

export interface CartItem {
  id: number;
  product_id: number;
  titulo: string;
  imagen_url: string | null;
  quantity: number;
  stock: number;
  precio: number;
  en_oferta: boolean;
  precio_oferta: number | null;
  precio_actual: number;
  subtotal: number;
}

export interface CartResponse {
  items: CartItem[];
  total_items: number;
  subtotal: number;
  envio: number;
  envio_gratis_desde: number;
  total: number;
}

export const getCart = async (): Promise<CartResponse> => {
  const { data } = await apiClient.get<CartResponse>('/cart');
  return data;
};

export const addCartItem = async (product_id: number, quantity = 1): Promise<CartResponse> => {
  const { data } = await apiClient.post<CartResponse>('/cart/items', { product_id, quantity });
  return data;
};

export const updateCartItem = async (productId: number, quantity: number): Promise<CartResponse> => {
  const { data } = await apiClient.patch<CartResponse>(`/cart/items/${productId}`, { quantity });
  return data;
};

export const removeCartItem = async (productId: number): Promise<CartResponse> => {
  const { data } = await apiClient.delete<CartResponse>(`/cart/items/${productId}`);
  return data;
};

export interface ShippingConfig {
  flatRate: number;
  freeFrom: number;
}

export interface CartMergeAdjustment {
  product_id: number;
  motivo: 'sin_stock' | 'ajustado_stock';
  solicitado: number;
  aplicado: number;
}

export interface CartMergeResponse extends CartResponse {
  ajustes?: CartMergeAdjustment[];
}

export const getShippingConfig = async (): Promise<ShippingConfig> => {
  const { data } = await apiClient.get<ShippingConfig>('/cart/config');
  return {
    flatRate: aNumero(data.flatRate),
    freeFrom: aNumero(data.freeFrom),
  };
};

export const clearCart = async (): Promise<CartResponse> => {
  const { data } = await apiClient.delete<CartResponse>('/cart');
  return data;
};

export const mergeCart = async (
  items: { product_id: number; quantity: number }[]
): Promise<CartMergeResponse> => {
  const { data } = await apiClient.post<CartMergeResponse>('/cart/merge', { items });
  return data;
};

// --- Marcas ---

export const getMarcas = async (): Promise<Marca[]> => {
  const { data } = await apiClient.get<Marca[]>('/marcas');
  return data.map((m) => ({
    ...m,
    id_marca: aNumero(m.id_marca),
  }));
};

// --- Administración (requieren rol admin) ---

export interface ProductoPayload {
  titulo?: string;
  descripcion?: string | null;
  precio?: number;
  imagen_url?: string | null;
  en_oferta?: boolean;
  precio_oferta?: number | null;
  en_carrusel?: boolean;
  orden_carrusel?: number;
  id_categoria?: number | null;
  id_subcategoria?: number | null;
  marca_id?: number | null;
  stock?: number;
  activo?: boolean;
}

export interface BannerPayload {
  titulo?: string;
  imagen?: string;
  enlace?: string | null;
  orden?: number;
  activo?: boolean;
}

const normalizarBanner = (b: Banner): Banner => ({
  ...b,
  id: aNumero(b.id),
  orden: aNumero(b.orden),
  activo: Boolean(b.activo),
});

export const getProductosAdmin = async (): Promise<ProductoConCategoria[]> => {
  const { data } = await apiClient.get<ProductoConCategoria[]>('/productos/admin');
  return data.map(normalizarProducto);
};

export const getProductoAdminPorId = async (id: number | string): Promise<ProductoConCategoria> => {
  const { data } = await apiClient.get<ProductoConCategoria>(`/productos/admin/${encodeURIComponent(id)}`);
  return normalizarProducto(data);
};

export const crearProducto = async (payload: ProductoPayload): Promise<ProductoConCategoria> => {
  const { data } = await apiClient.post<ProductoConCategoria>('/productos', payload);
  return normalizarProducto(data);
};

export const actualizarProducto = async (
  id: number | string,
  payload: ProductoPayload
): Promise<ProductoConCategoria> => {
  const { data } = await apiClient.patch<ProductoConCategoria>(`/productos/${encodeURIComponent(id)}`, payload);
  return normalizarProducto(data);
};

export const reponerStockProducto = async (
  id: number | string,
  cantidad: number
): Promise<{ id: number; titulo: string; stock: number }> => {
  const { data } = await apiClient.patch<{ id: number; titulo: string; stock: number }>(
    `/productos/${encodeURIComponent(id)}/stock`,
    { cantidad }
  );
  return { ...data, id: aNumero(data.id), stock: aNumero(data.stock) };
};

export const establecerStockProducto = async (
  id: number | string,
  stock: number
): Promise<{ id: number; titulo: string; stock: number }> => {
  const { data } = await apiClient.patch<{ id: number; titulo: string; stock: number }>(
    `/productos/${encodeURIComponent(id)}/stock`,
    { stock }
  );
  return { ...data, id: aNumero(data.id), stock: aNumero(data.stock) };
};

export const eliminarProducto = async (id: number | string): Promise<void> => {
  await apiClient.delete(`/productos/${encodeURIComponent(id)}`);
};

export const getBannersAdmin = async (): Promise<Banner[]> => {
  const { data } = await apiClient.get<Banner[]>('/banners/admin');
  return data.map(normalizarBanner);
};

export const crearBanner = async (payload: BannerPayload): Promise<Banner> => {
  const { data } = await apiClient.post<Banner>('/banners', payload);
  return normalizarBanner(data);
};

export const actualizarBanner = async (id: number | string, payload: BannerPayload): Promise<Banner> => {
  const { data } = await apiClient.patch<Banner>(`/banners/${encodeURIComponent(id)}`, payload);
  return normalizarBanner(data);
};

export const eliminarBanner = async (id: number | string): Promise<void> => {
  await apiClient.delete(`/banners/${encodeURIComponent(id)}`);
};

function leerArchivoComoDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('No se pudo leer el archivo seleccionado'));
      }
    };
    reader.onerror = () => reject(new Error('Error al leer el archivo de imagen'));
    reader.readAsDataURL(file);
  });
}

export const subirImagen = async (file: File): Promise<{ url: string; storage: string }> => {
  const dataUrl = await leerArchivoComoDataUrl(file);
  const { data } = await apiClient.post<{ url: string; storage: string }>('/uploads', { dataUrl });
  return data;
};

export const getUsuariosAdmin = async (): Promise<Usuario[]> => {
  const { data } = await apiClient.get<Usuario[]>('/auth/users');
  return data.map((u) => ({
    ...u,
    id_usuario: aNumero(u.id_usuario),
  }));
};

export const actualizarRolUsuario = async (
  id: number | string,
  rol: 'admin' | 'cliente'
): Promise<Usuario> => {
  const { data } = await apiClient.patch<{ user: Usuario }>(`/auth/users/${encodeURIComponent(id)}/rol`, {
    rol,
  });
  return {
    ...data.user,
    id_usuario: aNumero(data.user.id_usuario),
  };
};
