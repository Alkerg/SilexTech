import { isAxiosError } from 'axios';
import apiClient from './client';
import type { Categoria, ProductoConCategoria, Usuario } from '../types/database';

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
});

export const getProductos = async (): Promise<ProductoConCategoria[]> => {
  const { data } = await apiClient.get<ProductoConCategoria[]>('/productos');
  return data.map(normalizarProducto);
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
