import { tarjeta, tituloSeccion } from "./ProfilePage";
import UserInfoField from "./UserInfoField";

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
  return (
    <section className="flex flex-col items-stretch gap-4">
      <h2 className={tituloSeccion}>Información de Usuario</h2>

      <form
        onSubmit={(e) => e.preventDefault()}
        className={`${tarjeta} flex flex-col items-start p-6`}
      >
        <div className="flex w-full max-w-[672px] flex-col items-stretch gap-4">
          <div className="flex items-center gap-4">
            <UserInfoField etiqueta="Nombre" defaultValue={nombre} className="flex-1" />
            <UserInfoField etiqueta="Apellidos" defaultValue={apellido} className="flex-1" />
          </div>
          <UserInfoField etiqueta="Correo Electrónico" type="email" defaultValue={email} />
          <UserInfoField etiqueta="Teléfono" type="tel" defaultValue={telefono} />
          <UserInfoField etiqueta="Contraseña" type="password" defaultValue="••••••••••••" />

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="reset"
              className="cursor-pointer rounded-md bg-slate-100 px-4 py-2 text-sm leading-[1.43] font-semibold text-slate-900 shadow-sm hover:bg-slate-200"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="cursor-pointer rounded-md bg-brand px-5 py-2 text-sm leading-[1.43] font-bold text-white shadow-sm hover:brightness-110"
            >
              Guardar Cambios
            </button>
          </div>
        </div>
      </form>
    </section>
  );
}
