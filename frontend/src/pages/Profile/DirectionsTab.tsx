import { useState } from "react";
import DirectionCard from "../../components/Directions/DirectionCard";
import NewDirectionModal from "../../components/Directions/NewDirectionModal";
import Button from "../../shared/Button/Button";
import { tituloSeccion } from "./ProfilePage";

export interface Direction {
  nombre: string;
  lineas: string[];
  predeterminada?: boolean;
}

const directions: Direction[] = [
  {
    nombre: 'Alex Vance',
    lineas: [
      '742 Evergreen Terrace, Suite 400',
      'Miraflores, Lima, Lima',
      'Perú',
      'Tel: +1 (555) 382-9104',
    ],
    predeterminada: true,
  },
  {
    nombre: 'Alex Vance (Oficina)',
    lineas: [
      '100 Technology Parkway, Piso 3',
      'San Isidro, Lima, Lima',
      'Perú',
      'Tel: +1 (555) 382-9104',
    ],
  },
];

export default function DirectionsTab() {
  const [modalAbierto, setModalAbierto] = useState(false);

  return (
    <section className="flex flex-col items-stretch gap-4">
      <div className="flex items-center justify-between">
        <h2 className={tituloSeccion}>Direcciones Guardadas</h2>
        <Button size="sm" icon="add" onClick={() => setModalAbierto(true)}>
          Nueva Dirección
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {directions.map((direction) => (
          <DirectionCard direccion={direction}/>
        ))}
      </div>

      {modalAbierto && <NewDirectionModal onClose={() => setModalAbierto(false)} />}
    </section>
  );
}