import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { ReactNode } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/auth/LoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';
import { CustomerOrderPage } from './pages/customer/CustomerOrderPage';
import { CustomerOrdersPage } from './pages/customer/CustomerOrdersPage';
import { CustomerOrderDetailPage } from './pages/customer/CustomerOrderDetailPage';
import { RestaurantDashboardPage } from './pages/restaurant/RestaurantDashboardPage';
import { RiderDashboardPage } from './pages/rider/RiderDashboardPage';
import { OperationsDashboardPage } from './pages/operations/OperationsDashboardPage';
import { DashboardShell } from './components/shared/DashboardShell';
import { LoadingState } from './components/shared/States';
import type { UserRole } from './services/types';

function FullScreenLoader() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <LoadingState label="Loading Tomato Live…" />
    </div>
  );
}

function RequireAuth({ children, roles }: { children: ReactNode; roles?: UserRole[] }) {
  const { isAuthenticated, role, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) return <FullScreenLoader />;
  if (!isAuthenticated) return <Navigate to="/auth/login" state={{ from: location }} replace />;
  if (roles && role && !roles.includes(role)) {
    return <Navigate to={homeForRole(role)} replace />;
  }
  return <>{children}</>;
}

export function homeForRole(role: UserRole | null | undefined): string {
  switch (role) {
    case 'RESTAURANT':
      return '/app/restaurant';
    case 'RIDER':
      return '/app/rider';
    case 'ADMIN':
      return '/app/operations';
    case 'CUSTOMER':
    default:
      return '/app/order';
  }
}

function AppRoutes() {
  const { isAuthenticated, role } = useAuth();

  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/auth/login" element={<LoginPage />} />
      <Route path="/auth/register" element={<RegisterPage />} />

      <Route
        path="/app"
        element={
          <RequireAuth>
            <DashboardShell>
              <Outlet />
            </DashboardShell>
          </RequireAuth>
        }
      >
        <Route index element={<Navigate to={homeForRole(role)} replace />} />
        <Route
          path="order"
          element={
            <RequireAuth roles={['CUSTOMER']}>
              <CustomerOrderPage />
            </RequireAuth>
          }
        />
        <Route
          path="orders"
          element={
            <RequireAuth roles={['CUSTOMER']}>
              <CustomerOrdersPage />
            </RequireAuth>
          }
        />
        <Route
          path="orders/:orderId"
          element={
            <RequireAuth roles={['CUSTOMER']}>
              <CustomerOrderDetailPage />
            </RequireAuth>
          }
        />
        <Route
          path="restaurant"
          element={
            <RequireAuth roles={['RESTAURANT', 'ADMIN']}>
              <RestaurantDashboardPage />
            </RequireAuth>
          }
        />
        <Route
          path="rider"
          element={
            <RequireAuth roles={['RIDER', 'ADMIN']}>
              <RiderDashboardPage />
            </RequireAuth>
          }
        />
        <Route
          path="operations"
          element={
            <RequireAuth roles={['ADMIN', 'RESTAURANT']}>
              <OperationsDashboardPage />
            </RequireAuth>
          }
        />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  );
}
