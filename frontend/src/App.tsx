import { BrowserRouter, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { CartProvider } from "./context/CartContext";
import { WishlistProvider } from "./context/WishlistContext";
import { AiProvider } from "./context/AiContext";
import { ToastProvider } from "./components/Toast";
import Navbar from "./components/Navbar";
import AiAssistant from "./components/AiAssistant";
import ProtectedRoute from "./components/ProtectedRoute";
import Catalog from "./pages/Catalog";
import ProductDetail from "./pages/ProductDetail";
import CartPage from "./pages/CartPage";
import Orders from "./pages/Orders";
import Login from "./pages/Login";
import Register from "./pages/Register";
import MockPayment from "./pages/MockPayment";
import CheckoutSuccess from "./pages/CheckoutSuccess";
import Wishlist from "./pages/Wishlist";
import Dashboard from "./pages/Dashboard";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <AiProvider>
          <WishlistProvider>
          <CartProvider>
            <div className="flex min-h-screen flex-col">
              <Navbar />
              <main className="flex-1">
                <Routes>
                  <Route path="/" element={<Catalog />} />
                  <Route path="/products/:slug" element={<ProductDetail />} />
                  <Route path="/login" element={<Login />} />
                  <Route path="/register" element={<Register />} />
                  <Route path="/forgot-password" element={<ForgotPassword />} />
                  <Route path="/reset-password" element={<ResetPassword />} />
                  <Route
                    path="/cart"
                    element={
                      <ProtectedRoute role="customer">
                        <CartPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/orders"
                    element={
                      <ProtectedRoute>
                        <Orders />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/wishlist"
                    element={
                      <ProtectedRoute role="customer">
                        <Wishlist />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/dashboard"
                    element={
                      <ProtectedRoute role="seller">
                        <Dashboard />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/checkout/mock"
                    element={
                      <ProtectedRoute role="customer">
                        <MockPayment />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/checkout/success"
                    element={
                      <ProtectedRoute role="customer">
                        <CheckoutSuccess />
                      </ProtectedRoute>
                    }
                  />
                </Routes>
              </main>
              <footer className="border-t border-line py-8 text-center text-sm text-muted">
                <span className="neon-animated font-semibold">Aura</span> —
                Django REST + React · Built as a portfolio project
              </footer>
              <AiAssistant />
            </div>
          </CartProvider>
          </WishlistProvider>
          </AiProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
