import apiClient from './client';
import type { Categoria, ProductoConCategoria, Usuario } from '../types/database';

const aNumero = (valor: unknown): number => Number(valor);

export const getCategorias = async (): Promise<Categoria[]> => {
  const { data } = await apiClient.get<Categoria[]>('/categorias');
  return data;
};

export const getProductos = async (): Promise<ProductoConCategoria[]> => {
  const { data } = await apiClient.get<ProductoConCategoria[]>('/productos');
  return data.map((p) => ({
    ...p,
    precio: aNumero(p.precio),
    precio_oferta: p.precio_oferta === null ? null : aNumero(p.precio_oferta),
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

export const login = async (email: string, password: string): Promise<SesionResponse> => {
  const { data } = await apiClient.post<SesionResponse>('/auth/login', { email, password });
  return data;
};

export const registrar = async (regData: RegistroData): Promise<SesionResponse> => {
  const { data } = await apiClient.post<SesionResponse>('/auth/register', regData);
  return data;
};
