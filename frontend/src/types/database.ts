// Tipos alineados con el esquema de Supabase (schema public).
// Nota: las columnas NUMERIC (precios, montos) pueden llegar como string desde node-postgres.

export interface Subcategoria {
  id_subcategoria: number;
  nombre: string;
}

export interface Categoria {
  id_categoria: number;
  nombre: string;
  descripcion: string | null;
  icono?: string | null;
  subcategorias?: Subcategoria[];
}

export interface Marca {
  id_marca: number;
  nombre: string;
}

export interface Producto {
  id: number;
  titulo: string;
  descripcion: string | null;
  precio: number;
  imagen_url: string | null;
  en_oferta: boolean | null;
  precio_oferta: number | null;
  en_carrusel?: boolean;
  orden_carrusel?: number;
  activo?: boolean;
  id_categoria: number | null;
  id_subcategoria?: number | null;
  marca_id?: number | null;
  stock?: number;
}

export interface ProductoConCategoria extends Producto {
  categoria_nombre: string | null;
  marca_nombre?: string | null;
}

export interface Banner {
  id: number;
  imagen: string;
  titulo: string;
  enlace: string | null;
  orden: number;
  activo: boolean;
}

export interface Inventario {
  id_inventario: number;
  id_producto: number | null;
  stock_disponible: number;
  stock_minimo: number;
  ultima_actualizacion: string | null;
}

export type RolUsuario = 'cliente' | 'admin' | (string & {});

export interface Usuario {
  id_usuario: number;
  nombre: string;
  apellido: string;
  email: string;
  telefono: string | null;
  rol: RolUsuario | null;
  fecha_registro: string | null;
  // password_hash nunca debe exponerse al frontend
}

export interface Carrito {
  id_carrito: number;
  id_usuario: number | null;
  fecha_actualizacion: string | null;
}

export interface CarritoItem {
  id_item: number;
  id_carrito: number | null;
  id_producto: number | null;
  cantidad: number;
}

export type EstadoPedido = 'pendiente' | (string & {});

export interface Pedido {
  id_pedido: number;
  id_usuario: number | null;
  fecha_pedido: string | null;
  estado: EstadoPedido;
  total: number;
}

export interface PedidoItem {
  id_item: number;
  id_pedido: number | null;
  id_producto: number | null;
  cantidad: number;
  precio_unitario: number;
  subtotal: number;
}

/** Artículo de un pedido con los datos del producto que devuelve GET /pedidos. */
export interface PedidoItemDetalle extends PedidoItem {
  titulo: string | null;
  imagen_url: string | null;
}

export interface PedidoConItems extends Pedido {
  articulos: PedidoItemDetalle[];
}

export interface Pago {
  id_pago: number;
  id_pedido: number | null;
  metodo_pago: string;
  monto: number;
  estado_transaccion: string;
  fecha_pago: string | null;
}

export interface Subcategoria {
      id_subcategoria: number;
      nombre: string;
    }

    export interface Categoria {
      id_categoria: number;
      nombre: string;
      descripcion: string | null;
      icono?: string | null;
      subcategorias?: Subcategoria[];
}