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

export const getProductos = async (): Promise<ProductoConCategoria[]> => {
  const { data } = await apiClient.get<ProductoConCategoria[]>('/productos');
  return data.map((p) => ({
    ...p,
    id: aNumero(p.id),
    id_categoria: p.id_categoria === null || p.id_categoria === undefined ? null : aNumero(p.id_categoria),
    id_subcategoria:
      p.id_subcategoria === null || p.id_subcategoria === undefined ? null : aNumero(p.id_subcategoria),
    marca_id: p.marca_id === null || p.marca_id === undefined ? null : aNumero(p.marca_id),
    marca_nombre: p.marca_nombre ?? null,
    precio: aNumero(p.precio),
    en_oferta: Boolean(p.en_oferta),
    precio_oferta: p.precio_oferta === null || p.precio_oferta === undefined ? null : aNumero(p.precio_oferta),
  }));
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
