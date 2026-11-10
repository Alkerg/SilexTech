import { useState, type SubmitEventHandler } from 'react';
import Icon from '../../shared/Icon/Icon';
import { useAuth } from '../../context/AuthContext';

const input = 'w-full bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-400';
const campo = 'flex items-center gap-2.5 rounded-md bg-slate-100 px-3.5 py-2.5';

function Campo({
  etiqueta,
  icono,
  ...props
}: { etiqueta: string; icono: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  const [visible, setVisible] = useState(false);
  const esPassword = props.type === 'password';
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-xs font-semibold text-slate-700">{etiqueta}</span>
      <div className={campo}>
        <Icon name={icono} className="text-xl! text-slate-400" />
        <input {...props} type={esPassword && visible ? 'text' : props.type} className={input} />
        {esPassword && (
          <button type="button" onClick={() => setVisible((v) => !v)} aria-label="Mostrar contraseña">
            <Icon name={visible ? 'visibility_off' : 'visibility'} className="text-xl! text-slate-400" />
          </button>
        )}
      </div>
    </label>
  );
}

export default function AuthModals() {
  const { modal, cerrarModal, abrirModal, iniciarSesion, registrarse } = useAuth();
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);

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
        className="relative flex w-110 max-w-full flex-col gap-6 rounded-2xl bg-white p-8 shadow-xl"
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
              <Campo etiqueta="Nombre" icono="person" name="nombre" required placeholder="Alex" />
              <Campo etiqueta="Apellido" icono="badge" name="apellido" required placeholder="Vance" />
            </div>
          )}
          <Campo etiqueta="Correo electrónico" icono="mail" name="email" type="email" required placeholder="tu@correo.com" />
          <Campo etiqueta="Contraseña" icono="lock" name="password" type="password" required minLength={6} placeholder="••••••••" />
          {!esLogin && (
            <Campo etiqueta="Confirmar contraseña" icono="lock_reset" name="confirmar" type="password" required minLength={6} placeholder="••••••••" />
          )}

          {error && (
            <p role="alert" className="text-sm text-rose-600">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={cargando}
            className="cursor-pointer rounded-md bg-brand px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:brightness-110 disabled:opacity-60"
          >
            {cargando ? 'Procesando...' : esLogin ? 'Ingresar' : 'Registrar'}
          </button>
        </form>

        <div className="flex flex-col items-center gap-3">
          <span className="text-xs text-slate-400">{esLogin ? '¿No tienes cuenta?' : '¿Ya tienes cuenta?'}</span>
          <button
            type="button"
            onClick={() => cambiar(esLogin ? 'registro' : 'login')}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-md border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Icon name={esLogin ? 'person_add' : 'login'} className="text-[18px]!" />
            {esLogin ? 'Crear una cuenta' : 'Iniciar sesión'}
          </button>
        </div>
      </div>
    </div>
  );
}
