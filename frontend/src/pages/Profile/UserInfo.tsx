import Button from "../../shared/Button/Button";
import Input from "../../shared/Input/Input";
import { tarjeta, tituloSeccion } from "./ProfilePage";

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
            <Input label="Nombre" defaultValue={nombre} containerClassName="flex-1" />
            <Input label="Apellidos" defaultValue={apellido} containerClassName="flex-1" />
          </div>
          <Input label="Correo Electrónico" type="email" defaultValue={email} />
          <Input label="Teléfono" type="tel" defaultValue={telefono} />
          <Input label="Contraseña" type="password" defaultValue="••••••••••••" />

          <div className="flex items-center justify-end gap-2 pt-2">
            <Button type="reset" variant="secondary">
              Cancelar
            </Button>
            <Button type="submit">
              Guardar Cambios
            </Button>
          </div>
        </div>
      </form>
    </section>
  );
}
