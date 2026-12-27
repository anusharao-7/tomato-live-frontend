import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, ChefHat, ChefHat as Kitchen, Inbox, RefreshCw, Timer } from 'lucide-react';
import { PageHeader } from '../../components/shared/DashboardShell';
import { EmptyState, LoadingState, NotConnectedState } from '../../components/shared/States';
import { StatusBadge, statusLabel } from '../../components/shared/OrderTimeline';
import { Button } from '../../components/ui/button';
import { Card, CardContent } from '../../components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs';
import { useAuth } from '../../contexts/AuthContext';
import { orderService } from '../../services/api';
import { ApiError } from '../../services/client';
import type { Order, OrderStatus } from '../../services/types';

const ACTIVE_STATUSES = ['PLACED', 'CONFIRMED', 'PREPARING', 'READY', 'DISPATCHED'];

export function RestaurantDashboardPage() {
  const { user } = useAuth();
  const restaurantId = user?.restaurantId ?? user?.id ?? '';
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [notConnected, setNotConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [autoNote, setAutoNote] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!restaurantId) {
      setLoading(false);
      setError('No restaurant account found in your session.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const order = await orderService.getOrder(restaurantId);
      setOrders(order ? [order] : []);
      setAutoNote(
        'Showing the most recent order your restaurant endpoint returns; a list endpoint can be wired in when the backend exposes one.'
      );
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        setOrders([]);
      } else if (err instanceof ApiError && err.message.includes('Cannot reach the server')) {
        setNotConnected(true);
      } else {
        setError(err instanceof ApiError ? err.message : 'Could not load orders.');
      }
    } finally {
      setLoading(false);
    }
  }, [restaurantId]);

  useEffect(() => {
    load();
  }, [load]);

  const changeStatus = async (order: Order, status: OrderStatus) => {
    setBusyId(order.id);
    setActionError(null);
    try {
      await orderService.updateStatus(order.id, status);
      await load();
    } catch (err) {
      setActionError(
        err instanceof ApiError ? err.message : 'Could not update the order status.'
      );
    } finally {
      setBusyId(null);
    }
  };

  if (loading) return <LoadingState label="Loading kitchen board…" />;

  if (notConnected) {
    return (
      <div className="mx-auto max-w-5xl">
        <PageHeader title="Restaurant dashboard" />
        <NotConnectedState />
      </div>
    );
  }

  const all = orders ?? [];
  const active = all.filter((order) => ACTIVE_STATUSES.includes(String(order.status)));
  const completed = all.filter((order) => !ACTIVE_STATUSES.includes(String(order.status)));

  const OrderCard = ({ order }: { order: Order }) => {
    const isBusy = busyId === order.id;
    const status = String(order.status);
    return (
      <Card className="shadow-card transition-shadow hover:shadow-cardHover">
        <CardContent className="p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-mono text-xs text-muted-foreground">#{order.id}</p>
              <p className="mt-0.5 font-semibold">
                {order.customerName ?? 'Customer order'}
              </p>
              {order.deliveryAddress && (
                <p className="mt-0.5 truncate text-xs text-muted-foreground">{order.deliveryAddress}</p>
              )}
            </div>
            <StatusBadge status={order.status} />
          </div>

          {Array.isArray(order.items) && order.items.length > 0 && (
            <ul className="mt-3 space-y-1 rounded-xl bg-muted/60 p-3 text-sm">
              {order.items.map((item, index) => (
                <li key={index} className="flex justify-between">
                  <span>
                    {item.quantity ?? 1} × {item.name ?? 'Item'}
                  </span>
                  {typeof item.price === 'number' && (
                    <span className="text-muted-foreground">
                      ${((item.price ?? 0) * (item.quantity ?? 1)).toFixed(2)}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-2">
            {(status === 'PLACED' || status === 'CONFIRMED') && (
              <>
                <Button
                  size="sm"
                  disabled={isBusy}
                  onClick={() => changeStatus(order, 'PREPARING')}
                >
                  <Kitchen className="mr-1.5 h-4 w-4" /> Accept & start preparing
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                  disabled={isBusy}
                  onClick={() => changeStatus(order, 'CANCELLED')}
                >
                  Reject
                </Button>
              </>
            )}
            {status === 'PREPARING' && (
              <Button size="sm" disabled={isBusy} onClick={() => changeStatus(order, 'READY')}>
                <CheckCircle2 className="mr-1.5 h-4 w-4" /> Mark READY
              </Button>
            )}
            {['READY', 'DISPATCHED', 'DELIVERED', 'CANCELLED'].includes(status) && (
              <span className="text-xs text-muted-foreground">
                {status === 'READY'
                  ? 'Waiting for a rider to be dispatched.'
                  : `Status: ${statusLabel(status)}.`}
              </span>
            )}
          </div>
        </CardContent>
      </Card>
    );
  };

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        title="Kitchen board"
        description="Incoming and active orders for your restaurant, updating as the dispatch engine moves them."
        action={
          <Button variant="outline" size="sm" onClick={load}>
            <RefreshCw className="mr-1.5 h-4 w-4" /> Refresh
          </Button>
        }
      />

      {autoNote && (
        <p className="mb-4 flex items-start gap-2 rounded-xl bg-muted/70 px-4 py-3 text-xs text-muted-foreground">
          <Timer className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          {autoNote}
        </p>
      )}

      {error && (
        <div className="mb-4 rounded-xl border border-destructive/25 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          {error}
        </div>
      )}
      {actionError && (
        <div className="mb-4 rounded-xl border border-destructive/25 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          {actionError}
        </div>
      )}

      <Tabs defaultValue="active">
        <TabsList>
          <TabsTrigger value="active">Active ({active.length})</TabsTrigger>
          <TabsTrigger value="completed">Completed ({completed.length})</TabsTrigger>
        </TabsList>
        <TabsContent value="active" className="mt-4 space-y-3">
          {active.length === 0 ? (
            <EmptyState
              icon={<Inbox className="h-10 w-10" />}
              title="No active orders"
              description="New orders will appear here the moment customers place them."
              action={
                <Button variant="outline" size="sm" onClick={load}>
                  <RefreshCw className="mr-1.5 h-4 w-4" /> Check again
                </Button>
              }
            />
          ) : (
            active.map((order) => <OrderCard key={order.id} order={order} />)
          )}
        </TabsContent>
        <TabsContent value="completed" className="mt-4 space-y-3">
          {completed.length === 0 ? (
            <EmptyState
              icon={<ChefHat className="h-10 w-10" />}
              title="Nothing completed yet"
              description="Delivered and cancelled orders land here."
            />
          ) : (
            completed.map((order) => <OrderCard key={order.id} order={order} />)
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
