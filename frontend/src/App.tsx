import { useEffect, useState } from 'react';
import { getCategorias, getProductos } from './services/api';
import type { Categoria, Producto } from './types/database';

export function App() {
  const [, setCategorias] = useState<Categoria[]>([]);
  const [, setProductos] = useState<Producto[]>([]);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    Promise.all([getCategorias(), getProductos()])
      .then(([cats, prods]) => {
        setCategorias(cats);
        setProductos(prods);
      })
      .catch((err) => console.error(err))
      .finally(() => setCargando(false));
  }, []);

  if (cargando) return <p>Cargando catálogo...</p>;

  return (
    <header>
      <div className="bg-red-500" />
      Hola
    </header>
  );
}

export default App;
