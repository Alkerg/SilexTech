import { RouterProvider } from 'react-router-dom';
import { router } from './router';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import AuthModals from './components/AuthModals/AuthModals';

export function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <RouterProvider router={router} />
        <AuthModals />
      </CartProvider>
    </AuthProvider>
  );
}

export default App;
