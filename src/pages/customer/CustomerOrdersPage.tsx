import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ReceiptText, RefreshCw } from 'lucide-react';
import { PageHeader } from '../../components/shared/DashboardShell';
import { EmptyState, LoadingState, NotConnectedState } from '../../components/shared/States';
import { StatusBadge } from '../../components/shared/OrderTimeline';
import { Button } from '../../components/ui/button';
import { Card, CardContent } from '../../components/ui/card';
import { useAuth } from '../../contexts/AuthContext';
import { orderService } from '../../services/api';
import { ApiError } from '../../services/client';
import type { Order } from '../../services/types';

/**
 * The public API has no list endpoint, so history is reconstructed from the
 * most recent order the backend knows about for this account. When the
 * backend exposes a list endpoint, fetch it here instead.
 */
export function CustomerOrdersPage() {
  const { userId } = useAuth();
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [notConnected, setNotConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!userId) {
      setLoading(false);
      setError('We could not identify your account from the session. Sign in again.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const order = await orderService.getOrder(userId);
      setOrders(order ? [order] : []);
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        setOrders([]);
      } else if (err instanceof ApiError && err.message.includes('Cannot reach the server')) {
        setNotConnected(true);
      } else {
        setError(err instanceof ApiError ? err.message : 'Could not load your orders.');
      }
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <LoadingState label="Fetching your orders…" />;

  if (notConnected) {
    return (
      <div className="mx-auto max-w-4xl">
        <PageHeader title="My orders" />
        <NotConnectedState />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title="My orders"
        description="Everything you have ordered, newest first."
        action={
          <Button variant="outline" size="sm" onClick={load}>
            <RefreshCw className="mr-1.5 h-4 w-4" /> Refresh
          </Button>
        }
      />

      {error && (
        <div className="mb-4 rounded-xl border border-destructive/25 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          {error}
        </div>
      )}

      {orders && orders.length === 0 ? (
        <EmptyState
          icon={<ReceiptText className="h-10 w-10" />}
          title="No orders yet"
          description="When you place your first order it will show up here with live tracking."
          action={
            <Button asChild>
              <Link to="/app/order">Place your first order</Link>
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {orders?.map((order) => (
            <Link key={order.id} to={`/app/orders/${encodeURIComponent(order.id)}`} className="block">
              <Card className="shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:shadow-cardHover">
                <CardContent className="flex items-center justify-between gap-4 p-5">
                  <div className="min-w-0">
                    <p className="font-mono text-xs text-muted-foreground">#{order.id}</p>
                    <p className="mt-0.5 truncate font-semibold">
                      {order.restaurantName ?? 'Restaurant order'}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {order.placedAt ?? order.createdAt
                        ? new Date((order.placedAt ?? order.createdAt) as string).toLocaleString()
                        : '—'}
                      {typeof order.total === 'number' ? ` · $${order.total.toFixed(2)}` : ''}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <StatusBadge status={order.status} />
                    <ArrowRight className="h-4 w-4 text-muted-foreground" />
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
