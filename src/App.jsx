import { lazy, Suspense, useState, useEffect } from "react";
import { Navbar } from "./components/Navbar";
import { Footer } from "./components/Footer";
import { WhatsAppButton } from "./components/WhatsAppButton";
import { ScrollToTop } from "./components/ScrollToTopButton";
import { Route, Routes, Navigate, Link } from "react-router-dom";
import HomePage from "./pages/home/HomePage";
import CataloguePage from "./pages/catalogue/CataloguePage";
import { CartDrawer } from "./components/CartDrawer";
import { CartProvider, useCart } from "./context/CartContext";
import { ToastProvider } from "./context/ToastContext";
import { Analytics } from "@vercel/analytics/react";
import { supabase } from "./supabaseClient";

const AdminLogin = lazy(() => import("./pages/admin/AdminLogin"));
const AdminDashboard = lazy(() => import("./pages/admin/AdminDashboard"));

function PantallaCarga({ texto = "Cargando..." }) {
  return (
    <div className="min-h-screen bg-black text-white flex items-center justify-center">
      {texto}
    </div>
  );
}

function ProtectedRoute({ children }) {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  if (loading) {
    return <PantallaCarga texto="Verificando acceso..." />;
  }

  if (!session) {
    return <Navigate to="/admin/login" replace />;
  }

  return children;
}

function NotFound() {
  return (
    <section className="min-h-[70vh] flex flex-col items-center justify-center text-center px-6 pt-32 pb-16">
      <p className="text-amber-500 text-xs tracking-[0.3em] uppercase mb-3">
        Error 404
      </p>
      <h1 className="text-white text-3xl sm:text-4xl font-serif mb-4">
        Página no encontrada
      </h1>
      <p className="text-neutral-400 text-sm mb-8">
        La página que buscás no existe o fue movida.
      </p>
      <Link
        to="/"
        className="px-6 py-3 bg-amber-500 hover:bg-amber-600 text-black text-[11px] tracking-[0.3em] font-bold uppercase rounded-sm transition-colors"
      >
        Volver al inicio
      </Link>
    </section>
  );
}

function MainLayout() {
  const {
    cartItems,
    isCartOpen,
    setIsCartOpen,
    updateQuantity,
    removeItem,
    totalCount,
    totalPrice,
  } = useCart();

  return (
    <div className="bg-black text-white font-sans min-h-screen flex flex-col justify-between">
      <Navbar />

      <main className="grow">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/catalogue" element={<CataloguePage />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>

      <Footer />

      <WhatsAppButton />
      <ScrollToTop />

      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        cartItems={cartItems}
        totalCount={totalCount}
        totalPrice={totalPrice}
        onUpdateQuantity={updateQuantity}
        onRemoveItem={removeItem}
      />
    </div>
  );
}

export function App() {
  return (
    <ToastProvider>
      <CartProvider>
        <Suspense fallback={<PantallaCarga />}>
          <Routes>
            <Route path="/admin/login" element={<AdminLogin />} />

            <Route
              path="/admin"
              element={
                <ProtectedRoute>
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<MainLayout />} />
          </Routes>
        </Suspense>
        <Analytics />
      </CartProvider>
    </ToastProvider>
  );
}

export default App;
