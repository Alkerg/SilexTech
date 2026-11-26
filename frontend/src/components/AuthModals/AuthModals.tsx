import { useEffect, useRef, useState, type SubmitEventHandler } from 'react';
import Button from '../../shared/Button/Button';
import Icon from '../../shared/Icon/Icon';
import Input from '../../shared/Input/Input';
import { useAuth } from '../../context/AuthContext';

interface GoogleCredentialResponse {
  credential?: string;
}

interface GoogleAccountsId {
  initialize: (config: {
    client_id: string;
    callback: (response: GoogleCredentialResponse) => void;
  }) => void;
  renderButton: (
    parent: HTMLElement,
    options: {
      theme?: 'outline' | 'filled_blue' | 'filled_black';
      size?: 'large' | 'medium' | 'small';
      text?: 'signin_with' | 'signup_with' | 'continue_with';
      shape?: 'rectangular' | 'pill';
      width?: number;
    }
  ) => void;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: GoogleAccountsId;
      };
    };
  }
}

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined;

export default function AuthModals() {
  const { modal, cerrarModal, abrirModal, iniciarSesion, registrarse, iniciarSesionGoogle } = useAuth();
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);
  const googleBtnRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!modal || !GOOGLE_CLIENT_ID || !googleBtnRef.current) return;
    const container = googleBtnRef.current;

    const renderizar = () => {
      const gId = window.google?.accounts?.id;
      if (!gId) return;
      gId.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: async (res) => {
          if (!res.credential) return;
          setError('');
          setCargando(true);
          try {
            await iniciarSesionGoogle(res.credential);
          } catch (err) {
            setError(err instanceof Error ? err.message : 'Error al iniciar sesión con Google');
          } finally {
            setCargando(false);
          }
        },
      });
      container.innerHTML = '';
      gId.renderButton(container, {
        theme: 'outline',
        size: 'large',
        text: modal === 'login' ? 'signin_with' : 'continue_with',
        shape: 'rectangular',
        width: Math.min(container.clientWidth || 376, 376),
      });
    };

    if (window.google?.accounts?.id) {
      renderizar();
      return;
    }

    const script = document.querySelector<HTMLScriptElement>(
      'script[src="https://accounts.google.com/gsi/client"]'
    );
    script?.addEventListener('load', renderizar);
    return () => {
      script?.removeEventListener('load', renderizar);
    };
  }, [modal, iniciarSesionGoogle]);

  if (!modal) return null;
  const esLogin = modal === 'login';

  const cambiar = (destino: 'login' | 'registro') => {
    setError('');
    abrirModal(destino);
  };

  const onSubmit: SubmitEventHandler<HTMLFormElement> = async (e) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const email = String(f.get('email')).trim();
    const password = String(f.get('password'));
    setError('');

    if (!esLogin && password !== String(f.get('confirmar'))) {
      setError('Las contraseñas no coinciden');
      return;
    }

    setCargando(true);
    try {
      if (esLogin) {
        await iniciarSesion(email, password);
      } else {
        await registrarse({
          nombre: String(f.get('nombre')).trim(),
          apellido: String(f.get('apellido')).trim(),
          email,
          password,
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error inesperado');
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4" onClick={cerrarModal}>
      <div
        role="dialog"
        aria-modal="true"
        className="relative flex w-110 max-w-full flex-col gap-5 rounded-2xl bg-white p-8 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button type="button" onClick={cerrarModal} aria-label="Cerrar" className="absolute top-4 right-4 cursor-pointer">
          <Icon name="close" className="text-slate-400" />
        </button>

        <div className="flex flex-col gap-1">
          <h2 className="font-display text-2xl font-bold text-slate-900">
            {esLogin ? 'Iniciar sesión' : 'Crear cuenta'}
          </h2>
          <p className="text-sm text-slate-600">
            {esLogin ? 'Accede a tu cuenta de SilexTech para continuar' : 'Regístrate para comprar en SilexTech'}
          </p>
        </div>

        <form key={modal} onSubmit={onSubmit} className="flex flex-col gap-4">
          {!esLogin && (
            <div className="grid grid-cols-2 gap-3">
              <Input label="Nombre" icon="person" name="nombre" required placeholder="Alex" />
              <Input label="Apellido" icon="badge" name="apellido" required placeholder="Vance" />
            </div>
          )}
          <Input label="Correo electrónico" icon="mail" name="email" type="email" required placeholder="tu@correo.com" />
          <Input label="Contraseña" icon="lock" name="password" type="password" required minLength={6} placeholder="••••••••" />
          {!esLogin && (
            <Input label="Confirmar contraseña" icon="lock_reset" name="confirmar" type="password" required minLength={6} placeholder="••••••••" />
          )}

          {error && (
            <p role="alert" className="text-sm text-rose-600">
              {error}
            </p>
          )}

          <Button type="submit" size="lg" loading={cargando} className="w-full">
            {cargando ? 'Procesando...' : esLogin ? 'Ingresar' : 'Registrar'}
          </Button>
        </form>

        {GOOGLE_CLIENT_ID && (
          <div className="flex flex-col items-center gap-3">
            <div className="flex w-full items-center gap-3">
              <div className="h-px flex-1 bg-slate-200" />
              <span className="text-xs text-slate-400">o continúa con</span>
              <div className="h-px flex-1 bg-slate-200" />
            </div>
            <div ref={googleBtnRef} className="flex min-h-10 w-full justify-center" />
          </div>
        )}

        <div className="flex flex-col items-center gap-3">
          <span className="text-xs text-slate-400">{esLogin ? '¿No tienes cuenta?' : '¿Ya tienes cuenta?'}</span>
          <Button
            variant="outline"
            size="lg"
            icon={esLogin ? 'person_add' : 'login'}
            onClick={() => cambiar(esLogin ? 'registro' : 'login')}
            className="w-full"
          >
            {esLogin ? 'Crear una cuenta' : 'Iniciar sesión'}
          </Button>
        </div>
      </div>
    </div>
  );
}
