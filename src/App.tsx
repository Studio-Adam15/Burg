import React, { useEffect, useState } from 'react';
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
} from 'react-router-dom';
import { APIProvider } from '@vis.gl/react-google-maps';
import Lenis from 'lenis';
import { CartDrawer } from './components/CartDrawer';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { RestaurantProvider } from './context/RestaurantContext';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AdminLoginPage } from './pages/AdminLoginPage';
import { ContactPage } from './pages/ContactPage';
import { HomePage } from './pages/HomePage';
import { MenuPage } from './pages/MenuPage';

const MAPS_API_KEY = (
  import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined
)?.trim() || '';

function isAdminSubdomainHost(): boolean {
  if (typeof window === 'undefined') return false;
  return window.location.hostname.toLowerCase().startsWith('admin.');
}

const AppShell: React.FC<{ mapsAvailable: boolean }> = ({ mapsAvailable }) => {
  const location = useLocation();
  const adminHost = isAdminSubdomainHost();
  const isAdminRoute =
    adminHost || location.pathname.startsWith('/burgerizz-control');

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || isAdminRoute) return;

    const lenis = new Lenis({
      duration: 1.05,
      smoothWheel: true,
    });

    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
    };
  }, [isAdminRoute]);

  useEffect(() => {
    if (location.hash) {
      const target = document.getElementById(location.hash.replace('#', ''));
      if (target) {
        setTimeout(() => {
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 60);
        return;
      }
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [location.pathname, location.hash]);

  return (
    <div className="min-h-screen flex flex-col bg-[#0B0B0C] text-white">
      {!isAdminRoute && <Navbar />}
      <main className="flex-1">
        {adminHost ? (
          <Routes>
            <Route path="/login" element={<AdminLoginPage />} />
            <Route path="/burgerizz-control/login" element={<AdminLoginPage />} />
            <Route path="/burgerizz-control" element={<AdminDashboardPage />} />
            <Route path="/" element={<AdminDashboardPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        ) : (
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/menu" element={<MenuPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/burgerizz-control/login" element={<AdminLoginPage />} />
            <Route path="/burgerizz-control" element={<AdminDashboardPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        )}
      </main>
      {!isAdminRoute && <Footer />}
      {!isAdminRoute && <CartDrawer mapsAvailable={mapsAvailable} />}
    </div>
  );
};

export default function App() {
  const [quotaExceeded, setQuotaExceeded] = useState(false);

  useEffect(() => {
    const onQuota = () => setQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuota);
  }, []);

  const mapsAvailable = Boolean(MAPS_API_KEY) && !quotaExceeded;

  const content = (
    <BrowserRouter>
      {quotaExceeded && (
        <div
          role="alert"
          className="bg-amber-50 border-b border-amber-300 px-4 py-2 text-center text-sm text-amber-900 z-50 relative"
        >
          Google Maps demo API key quota exceeded.{' '}
          <a
            href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold underline hover:text-amber-700"
          >
            Learn how to switch to your own Google Cloud billing API key →
          </a>
        </div>
      )}
      <AppShell mapsAvailable={mapsAvailable} />
    </BrowserRouter>
  );

  return (
    <ErrorBoundary>
      <AuthProvider>
        <RestaurantProvider>
          <CartProvider>
            {MAPS_API_KEY ? (
              <APIProvider
                apiKey={MAPS_API_KEY}
                language="en"
                region="JO"
              >
                {content}
              </APIProvider>
            ) : (
              content
            )}
          </CartProvider>
        </RestaurantProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
