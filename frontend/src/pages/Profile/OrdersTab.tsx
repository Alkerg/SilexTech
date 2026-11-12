import OrderCard from "../../components/OrderCard/OrderCard";
import { tituloSeccion } from "./ProfilePage";


interface OrderedArticle {
  icono: string;
  nombre: string;
  detalle: string;
  precio: string;
}

export interface Order {
  numero: string;
  fecha: string;
  total: string;
  estado: string;
  articulos: OrderedArticle[];
}

const orders: Order[] = [
  {
    numero: '#PT-984210',
    fecha: '24 de octubre, 2024',
    total: '$1,289.98',
    estado: 'Completado',
    articulos: [
      {
        icono: 'desktop_windows',
        nombre: 'ASUS ROG Swift 32" OLED Gaming Monitor',
        detalle: 'Cantidad: 1',
        precio: '$1,199.99',
      },
      {
        icono: 'mode_fan',
        nombre: 'Lian Li Uni Fan SL-Infinity 3-Pack ARGB',
        detalle: 'Cantidad: 2',
        precio: '$89.99',
      },
    ],
  },
  {
    numero: '#PT-773129',
    fecha: '15 de septiembre, 2024',
    total: '$2,849.00',
    estado: 'Entregado',
    articulos: [
      {
        icono: 'developer_board',
        nombre: 'PulseTech Horizon Custom Liquid Rig',
        detalle: 'Intel Core i7-14700K • RTX 4080 Super • 64GB DDR5 • Cantidad: 1',
        precio: '$2,849.00',
      },
    ],
  },
];


export default function OrdersTab() {
  return (
    <section className="flex flex-col items-stretch gap-4">
      <div className="flex items-center justify-between">
        <h2 className={tituloSeccion}>Historial de Pedidos</h2>
        <span className="text-[11px] leading-[1.27] font-bold tracking-[0.66px] text-slate-400">
          {orders.length} pedidos registrados
        </span>
      </div>

      <div className="flex flex-col items-stretch gap-4">
        {orders.map((order) => (
          <OrderCard key={order.numero} pedido={order} />
        ))}
      </div>
    </section>
  );
}