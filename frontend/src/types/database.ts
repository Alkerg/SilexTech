export interface Categoria {
  id_categoria: number;
  nombre: string;
  descripcion?: string;
}

export interface Producto {
  id: number;
  titulo: string;
  descripcion?: string;
  precio: number;
  imagen_url?: string;
  en_oferta: boolean;
  precio_oferta?: number | null;
  id_categoria: number;
}
