import { createBrowserRouter } from 'react-router-dom';
import LandingPage from './pages/LandingPage/LandingPage';
import CartPage from './pages/Cart/CartPage';
import OrderConfirmationPage from './pages/OrderConfirmation/OrderConfirmationPage';
import ProfilePage from './pages/Profile/ProfilePage';
import PlaceholderPage from './pages/Placeholder/PlaceholderPage';
import ProductDetailPage from './pages/ProductDetail/ProductDetailPage';
import SearchPage from './pages/Search/SearchPage';
import AdminDashboardPage from './pages/Admin/AdminDashboardPage';
import AdminProductFormPage from './pages/Admin/AdminProductFormPage';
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
  {
    path: '/inventario',
    element: (
      <ProtectedRoute requireAdmin>
        <AdminDashboardPage />
      </ProtectedRoute>
    ),
  },
  {
    path: '/inventario/nuevo',
    element: (
      <ProtectedRoute requireAdmin>
        <AdminProductFormPage />
      </ProtectedRoute>
    ),
  },
  {
    path: '/inventario/:id/editar',
    element: (
      <ProtectedRoute requireAdmin>
        <AdminProductFormPage />
      </ProtectedRoute>
    ),
  },
  { path: '*', element: <PlaceholderPage title="Página no encontrada" /> },
]);
