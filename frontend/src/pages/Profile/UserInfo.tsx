import { useState, type SubmitEventHandler } from 'react';
import { useAuth } from '../../context/AuthContext';
import Button from '../../shared/Button/Button';
import Input from '../../shared/Input/Input';
import { tarjeta, tituloSeccion } from './ProfilePage';

export default function UserInfo({
  nombre,
  apellido,
  email,
  telefono,
}: {
  nombre: string;
  apellido: string;
  email: string;
  telefono: string;
}) {
  const { actualizarUsuario } = useAuth();
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState<{ tipo: 'ok' | 'error'; texto: string } | null>(null);

  const onSubmit: SubmitEventHandler<HTMLFormElement> = async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    const datos = new FormData(form);
    const password = String(datos.get('password') ?? '');
    setMensaje(null);
    setGuardando(true);

    try {
      await actualizarUsuario({
        nombre: String(datos.get('nombre') ?? '').trim(),
        apellido: String(datos.get('apellido') ?? '').trim(),
        email: String(datos.get('email') ?? '').trim(),
        telefono: String(datos.get('telefono') ?? '').trim(),
        ...(password ? { password } : {}),
      });
      const inputPass = form.elements.namedItem('password') as HTMLInputElement | null;
      if (inputPass) inputPass.value = '';
      setMensaje({ tipo: 'ok', texto: 'Cambios guardados correctamente' });
    } catch (err) {
      setMensaje({
        tipo: 'error',
        texto: err instanceof Error ? err.message : 'No se pudo actualizar el perfil',
      });
    } finally {
      setGuardando(false);
    }
  };

  return (
    <section className="flex flex-col items-stretch gap-4">
      <h2 className={tituloSeccion}>Información de Usuario</h2>

      <form
        key={`${email}-${nombre}-${apellido}-${telefono}`}
        onSubmit={onSubmit}
        onReset={() => setMensaje(null)}
        className={`${tarjeta} flex flex-col items-start p-6`}
      >
        <div className="flex w-full max-w-[672px] flex-col items-stretch gap-4">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <Input
              label="Nombre"
              name="nombre"
              defaultValue={nombre}
              required
              containerClassName="flex-1"
            />
            <Input
              label="Apellidos"
              name="apellido"
              defaultValue={apellido}
              containerClassName="flex-1"
            />
          </div>
          <Input label="Correo Electrónico" name="email" type="email" defaultValue={email} required />
          <Input label="Teléfono" name="telefono" type="tel" defaultValue={telefono} placeholder="+51 999 999 999" />
          <Input
            label="Nueva Contraseña"
            name="password"
            type="password"
            minLength={6}
            placeholder="Dejar en blanco para mantener la actual"
          />

          {mensaje && (
            <p
              role="status"
              className={`text-sm font-medium ${
                mensaje.tipo === 'ok' ? 'text-emerald-600' : 'text-rose-600'
              }`}
            >
              {mensaje.texto}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <Button type="reset" variant="secondary" disabled={guardando}>
              Cancelar
            </Button>
            <Button type="submit" loading={guardando}>
              {guardando ? 'Guardando...' : 'Guardar Cambios'}
            </Button>
          </div>
        </div>
      </form>
    </section>
  );
}
