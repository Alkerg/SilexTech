import { createContext, useContext, useState, type ReactNode } from 'react';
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
  cerrarSesion: () => void;
}

const CLAVE = 'silextech_sesion';

const AuthContext = createContext<AuthContextValue | null>(null);

function leerSesion(): Usuario | null {
  try {
    const raw = localStorage.getItem(CLAVE);
    return raw ? (JSON.parse(raw).user as Usuario) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<Usuario | null>(leerSesion);
  const [modal, setModal] = useState<ModalAuth>(null);

  const guardar = (sesion: api.SesionResponse) => {
    localStorage.setItem(CLAVE, JSON.stringify(sesion));
    setUser(sesion.user);
    setModal(null);
  };

  const value: AuthContextValue = {
    user,
    modal,
    abrirModal: setModal,
    cerrarModal: () => setModal(null),
    iniciarSesion: async (email, password) => guardar(await api.login(email, password)),
    registrarse: async (data) => guardar(await api.registrar(data)),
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
