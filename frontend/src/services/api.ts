import type { Categoria, Producto } from '../types/database';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

export const getCategorias = async (): Promise<Categoria[]> => {
  const res = await fetch(`${API_URL}/categorias`);
  if (!res.ok) throw new Error('Error cargando categorías');
  return res.json();
};

export const getProductos = async (): Promise<Producto[]> => {
  const res = await fetch(`${API_URL}/productos`);
  if (!res.ok) throw new Error('Error cargando productos');
  return res.json();
};
