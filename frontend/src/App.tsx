import { useEffect, useState } from "react";
import { getCategorias, getProductos } from "./services/api";
import type { Categoria, Producto } from "./types/database";

export function App() {
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [productos, setProductos] = useState<Producto[]>([]);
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
    <div style={{ padding: "24px", fontFamily: "sans-serif" }}>
      <h1>SilexTech</h1>

      <h2>Categorías</h2>
      <ul>
        {categorias.map((cat) => (
          <li key={cat.id_categoria}>
            <strong>{cat.nombre}</strong> - {cat.descripcion}
          </li>
        ))}
      </ul>

      <h2>Productos</h2>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: "16px" }}>
        {productos.map((prod) => (
          <div key={prod.id} style={{ border: "1px solid #ddd", borderRadius: "8px", padding: "12px" }}>
            {prod.imagen_url && <img src={prod.imagen_url} alt={prod.titulo} style={{ width: "100%", height: "140px", objectFit: "cover" }} />}
            <h3>{prod.titulo}</h3>
            <p>S/ {prod.precio}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export default App;