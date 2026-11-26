import { createBrowserRouter } from 'react-router-dom';
import LandingPage from './pages/LandingPage/LandingPage';
import ProfilePage from './pages/Profile/ProfilePage';
import PlaceholderPage from './pages/Placeholder/PlaceholderPage';
import ProtectedRoute from './shared/ProtectedRoute/ProtectedRoute';

export const router = createBrowserRouter([
  { path: '/', element: <LandingPage /> },
  { path: '/buscar', element: <PlaceholderPage title="Búsqueda" /> },
  { path: '/producto/:id', element: <PlaceholderPage title="Detalle de producto" /> },
  { path: '/carrito', element: <PlaceholderPage title="Carrito" /> },
  {
    path: '/perfil',
    element: (
      <ProtectedRoute>
        <ProfilePage />
      </ProtectedRoute>
    ),
  },
  { path: '/inventario', element: <PlaceholderPage title="Inventario" /> },
  { path: '/inventario/nuevo', element: <PlaceholderPage title="Nuevo producto" /> },
  { path: '/inventario/:id/editar', element: <PlaceholderPage title="Editar producto" /> },
  { path: '*', element: <PlaceholderPage title="Página no encontrada" /> },
]);
