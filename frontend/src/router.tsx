import { createBrowserRouter } from 'react-router-dom';
import LandingPage from './pages/LandingPage/LandingPage';
import CartPage from './pages/Cart/CartPage';
import OrderConfirmationPage from './pages/OrderConfirmation/OrderConfirmationPage';
import ProfilePage from './pages/Profile/ProfilePage';
import PlaceholderPage from './pages/Placeholder/PlaceholderPage';
import ProductDetailPage from './pages/ProductDetail/ProductDetailPage';
import SearchPage from './pages/Search/SearchPage';
import ProtectedRoute from './shared/ProtectedRoute/ProtectedRoute';

export const router = createBrowserRouter([
  { path: '/', element: <LandingPage /> },
  { path: '/buscar', element: <SearchPage /> },
  { path: '/search', element: <SearchPage /> },
  { path: '/producto/:id', element: <ProductDetailPage /> },
  { path: '/carrito', element: <CartPage /> },
  {
    path: '/pedido/:id/confirmacion',
    element: (
      <ProtectedRoute>
        <OrderConfirmationPage />
      </ProtectedRoute>
    ),
  },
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
