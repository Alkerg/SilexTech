import { useState } from 'react';
import Icon from '../../shared/Icon/Icon';
import Navbar from '../../shared/Navbar/Navbar';
import Footer from '../../shared/Footer/Footer';
import { useAuth } from '../../context/AuthContext';
import { categoriasMock } from '../../data/landingMock';
import avatar from '../../assets/landing/avatar.jpg';
import OrdersTab from './OrdersTab';
import DirectionsTab from './DirectionsTab';
import UserInfo from './UserInfo';

type Tab = 'pedidos' | 'direcciones' | 'usuario';


const tabs: { id: Tab; etiqueta: string; icono: string }[] = [
  { id: 'pedidos', etiqueta: 'Pedidos', icono: 'receipt_long' },
  { id: 'direcciones', etiqueta: 'Direcciones', icono: 'place' },
  { id: 'usuario', etiqueta: 'Información de Usuario', icono: 'person' },
];

export const etiquetaCampo = 'text-[11px] leading-[1.27] font-bold tracking-[0.66px] text-slate-400 uppercase';
export const tarjeta = 'rounded-xl border border-slate-200 bg-white shadow-sm';
export const tituloSeccion = 'text-xl leading-[1.4] font-bold text-slate-900';


export default function ProfilePage() {
  const { user } = useAuth();
  const [tab, setTab] = useState<Tab>('pedidos');

  const nombre = user?.nombre ?? 'User';
  const apellido = user?.apellido ?? '';
  const email = user?.email ?? 'user@example.com';
  const telefono = user?.telefono ?? '999999999';

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar categorias={categoriasMock} />

      <main className="mx-auto flex w-full max-w-[1036px] flex-col gap-6 px-8 pt-8 pb-16 min-[1280px]:max-w-[1280px] min-[1280px]:px-[122px]">
        <div className="flex flex-col items-stretch gap-2">
          <div className="flex items-center gap-4">
            <img
              src={avatar}
              alt=""
              className="size-16 shrink-0 rounded-full border border-slate-200 object-cover shadow-sm"
            />
            <div className="flex flex-col items-start">
              <h1 className="text-2xl leading-[1.33] font-bold text-slate-900">
                {nombre} {apellido}
              </h1>
              <span className="text-[13px] leading-[1.54] font-medium text-slate-400">{email}</span>
            </div>
          </div>
          <div className="h-px w-full bg-slate-200" />
        </div>

        <div role="tablist" className="flex items-end gap-4 border-b border-slate-200">
          {tabs.map(({ id, etiqueta, icono }) => {
            const activo = tab === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={activo}
                onClick={() => setTab(id)}
                className={`-mb-px flex cursor-pointer items-center gap-2 border-b-2 px-4 py-2 text-sm leading-[1.43] ${
                  activo
                    ? 'border-brand font-bold text-brand'
                    : 'border-transparent font-semibold text-slate-400 hover:text-slate-600'
                }`}
              >
                <Icon name={icono} className="text-[18px]!" />
                {etiqueta}
              </button>
            );
          })}
        </div>

        <div className="flex flex-col items-stretch gap-10">
          {tab === 'pedidos' && <OrdersTab />}
          {tab === 'direcciones' && <DirectionsTab />}
          {tab === 'usuario' && (
            <UserInfo
              nombre={nombre}
              apellido={apellido}
              email={email}
              telefono={telefono}
            />
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
