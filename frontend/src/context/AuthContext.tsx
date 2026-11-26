import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Usuario } from '../types/database';
import * as api from '../services/api';

export type ModalAuth = 'login' | 'registro' | null;

interface AuthContextValue {
  user: Usuario | null;
  modal: ModalAuth;
  abrirModal: (modal: Exclude<ModalAuth, null>) => void;
  cerrarModal: () => void;
  iniciarSesion: (email: string, password: string) => Promise<void>;
  registrarse: (data: api.RegistroData) => Promise<void>;
  iniciarSesionGoogle: (credential: string) => Promise<void>;
  actualizarUsuario: (data: api.ActualizarPerfilData) => Promise<void>;
  cerrarSesion: () => void;
}

const CLAVE = 'silextech_sesion';

const AuthContext = createContext<AuthContextValue | null>(null);

function leerSesion(): api.SesionResponse | null {
  try {
    const raw = localStorage.getItem(CLAVE);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<api.SesionResponse>;
    return parsed?.token && parsed?.user ? (parsed as api.SesionResponse) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<Usuario | null>(() => leerSesion()?.user ?? null);
  const [modal, setModal] = useState<ModalAuth>(null);

  useEffect(() => {
    const sesion = leerSesion();
    if (!sesion) return;

    let activo = true;
    api
      .getMe()
      .then((freshUser) => {
        if (!activo) return;
        localStorage.setItem(CLAVE, JSON.stringify({ token: sesion.token, user: freshUser }));
        setUser(freshUser);
      })
      .catch((err: { response?: { status?: number } }) => {
        if (!activo) return;
        const status = err?.response?.status;
        if (status === 401 || status === 404) {
          localStorage.removeItem(CLAVE);
          setUser(null);
        }
      });

    return () => {
      activo = false;
    };
  }, []);

  const guardar = useCallback((sesion: api.SesionResponse) => {
    localStorage.setItem(CLAVE, JSON.stringify(sesion));
    setUser(sesion.user);
    setModal(null);
  }, []);

  const iniciarSesionGoogle = useCallback(
    async (credential: string) => guardar(await api.loginConGoogle(credential)),
    [guardar]
  );

  const actualizarUsuario = useCallback(
    async (data: api.ActualizarPerfilData) => guardar(await api.actualizarPerfil(data)),
    [guardar]
  );

  const value: AuthContextValue = {
    user,
    modal,
    abrirModal: setModal,
    cerrarModal: () => setModal(null),
    iniciarSesion: async (email, password) => guardar(await api.login(email, password)),
    registrarse: async (data) => guardar(await api.registrar(data)),
    iniciarSesionGoogle,
    actualizarUsuario,
    cerrarSesion: () => {
      localStorage.removeItem(CLAVE);
      setUser(null);
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider');
  return ctx;
}
