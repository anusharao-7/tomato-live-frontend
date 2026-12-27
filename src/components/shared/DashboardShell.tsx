import { NavLink, useNavigate } from 'react-router-dom';
import { Bike, ChefHat, LayoutDashboard, LogOut, Pizza, ShoppingBag, Menu, X } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { cn } from '../../lib/utils';
import type { UserRole } from '../../services/types';

interface NavItem {
  to: string;
  label: string;
  icon: React.ReactNode;
}

const NAV_BY_ROLE: Record<UserRole, { title: string; items: NavItem[] }> = {
  CUSTOMER: {
    title: 'Customer',
    items: [
      { to: '/app/order', label: 'Place order', icon: <ShoppingBag className="h-4 w-4" /> },
      { to: '/app/orders', label: 'My orders', icon: <LayoutDashboard className="h-4 w-4" /> },
    ],
  },
  RESTAURANT: {
    title: 'Restaurant',
    items: [
      { to: '/app/restaurant', label: 'Incoming orders', icon: <ChefHat className="h-4 w-4" /> },
    ],
  },
  RIDER: {
    title: 'Rider',
    items: [{ to: '/app/rider', label: 'Deliveries', icon: <Bike className="h-4 w-4" /> }],
  },
  ADMIN: {
    title: 'Operations',
    items: [
      { to: '/app/operations', label: 'Live overview', icon: <LayoutDashboard className="h-4 w-4" /> },
    ],
  },
};

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const { user, role, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const nav = NAV_BY_ROLE[role ?? 'CUSTOMER'];

  const handleLogout = () => {
    logout();
    navigate('/auth/login');
  };

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2 px-5 py-6">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <Pizza className="h-4.5 w-4.5" />
        </span>
        <span className="font-display text-lg font-bold tracking-tight">Tomato Live</span>
      </div>
      <div className="px-5 pb-2">
        <p className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
          {nav.title} dashboard
        </p>
      </div>
      <nav className="flex-1 space-y-1 px-3">
        {nav.items.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-primary/10 text-primary'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground'
              )
            }
          >
            {item.icon}
            {item.label}
          </NavLink>
        ))}
      </nav>
      <div className="border-t border-border px-5 py-4">
        <div className="mb-3 flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-sm font-bold text-primary">
            {(user?.name ?? user?.email ?? 'U').charAt(0).toUpperCase()}
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{user?.name ?? 'Signed in'}</p>
            <p className="truncate text-xs text-muted-foreground">{user?.email}</p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
        >
          <LogOut className="h-4 w-4" />
          Sign out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-background">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-border bg-card lg:block">
        {sidebar}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-foreground/40 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 bg-card shadow-xl">
            <button
              onClick={() => setMobileOpen(false)}
              className="absolute right-4 top-6 text-muted-foreground hover:text-foreground"
              aria-label="Close menu"
            >
              <X className="h-5 w-5" />
            </button>
            {sidebar}
          </aside>
        </div>
      )}

      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-border bg-card/90 px-4 py-3 backdrop-blur lg:hidden">
        <button
          onClick={() => setMobileOpen(true)}
          className="rounded-lg p-2 hover:bg-muted"
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        <span className="font-display font-bold">Tomato Live</span>
        <span className="h-5 w-5" />
      </header>

      <main className="px-4 py-6 sm:px-6 lg:ml-64 lg:px-10 lg:py-8">{children}</main>
    </div>
  );
}

export function PageHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{description}</p>}
      </div>
      {action}
    </div>
  );
}
