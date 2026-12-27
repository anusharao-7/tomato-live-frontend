import { useCallback, useEffect, useState } from 'react';
import { Activity, Bike, Clock, Package, Radio, RefreshCw, Satellite, TriangleAlert } from 'lucide-react';
import { PageHeader } from '../../components/shared/DashboardShell';
import { EmptyState, LoadingState, NotConnectedState } from '../../components/shared/States';
import { StatusBadge, statusLabel } from '../../components/shared/OrderTimeline';
import { LiveMap, type MapMarker } from '../../components/shared/LiveMap';
import { Button } from '../../components/ui/button';
import { Card, CardContent } from '../../components/ui/card';
import { operationsService, orderService } from '../../services/api';
import { ApiError } from '../../services/client';
import type { OperationsStats, Order } from '../../services/types';

const ACTIVE_STATUSES = ['PLACED', 'CONFIRMED', 'PREPARING', 'READY', 'DISPATCHED'];
const DELAY_THRESHOLD_MINUTES = 45;

function minutesSince(iso: string | undefined): number | null {
  if (!iso) return null;
  const time = new Date(iso).getTime();
  if (!Number.isFinite(time)) return null;
  return Math.floor((Date.now() - time) / 60000);
}

export function OperationsDashboardPage() {
  const [stats, setStats] = useState<OperationsStats | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [notConnected, setNotConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [statsAvailable, setStatsAvailable] = useState<boolean | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      // Stats endpoint may or may not exist on the backend; treat 404 as "not provisioned".
      const statsResult = await operationsService.getStats().catch((err) => {
        if (err instanceof ApiError && err.status === 404) {
          setStatsAvailable(false);
          return null;
        }
        throw err;
      });
      if (statsResult) {
        setStats(statsResult);
        setStatsAvailable(true);
      }
      setLastUpdated(new Date());
    } catch (err) {
      if (err instanceof ApiError && err.message.includes('Cannot reach the server')) {
        setNotConnected(true);
      } else {
        setError(err instanceof ApiError ? err.message : 'Could not load operations data.');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  // Live order board: the API exposes GET /api/orders/{id}; without a list
  // endpoint the board stays empty until an id is known. Poll nothing rather
  // than inventing data.
  useEffect(() => {
    load();
  }, [load]);

  // Periodic refresh of stats (not fake data — a re-fetch of the real feed).
  useEffect(() => {
    if (notConnected) return;
    const interval = setInterval(() => {
      if (!statsAvailable) return;
      operationsService
        .getStats()
        .then((next) => {
          setStats(next);
          setLastUpdated(new Date());
        })
        .catch(() => undefined);
    }, 15000);
    return () => clearInterval(interval);
  }, [notConnected, statsAvailable]);

  if (loading) return <LoadingState label="Connecting to the operations feed…" />;

  if (notConnected) {
    return (
      <div className="mx-auto max-w-6xl">
        <PageHeader title="Operations" />
        <NotConnectedState />
      </div>
    );
  }

  const activeOrders = orders.filter((order) => ACTIVE_STATUSES.includes(String(order.status)));
  const delayedOrders = orders.filter((order) => {
    const elapsed = minutesSince(order.placedAt ?? order.createdAt);
    return (
      elapsed !== null &&
      elapsed > DELAY_THRESHOLD_MINUTES &&
      String(order.status) !== 'DELIVERED' &&
      String(order.status) !== 'CANCELLED'
    );
  });

  const totalOrders = stats?.totalOrders ?? orders.length;
  const activeDeliveries = stats?.activeDeliveries ?? activeOrders.length;
  const availableRiders = stats?.availableRiders;
  const delayedCount = stats?.delayedOrders ?? delayedOrders.length;

  const cards: { label: string; value: string; icon: React.ReactNode; hint?: string }[] = [
    {
      label: 'Total orders',
      value: Number.isFinite(totalOrders) ? String(totalOrders) : '—',
      icon: <Package className="h-5 w-5" />,
      hint: stats ? 'From operations stats' : 'Awaiting stats endpoint',
    },
    {
      label: 'Active deliveries',
      value: Number.isFinite(activeDeliveries) ? String(activeDeliveries) : '—',
      icon: <Activity className="h-5 w-5" />,
      hint: stats ? 'In flight right now' : 'Awaiting stats endpoint',
    },
    {
      label: 'Available riders',
      value: Number.isFinite(availableRiders) ? String(availableRiders) : '—',
      icon: <Bike className="h-5 w-5" />,
      hint: availableRiders === undefined ? 'Not reported by backend' : 'Online & idle',
    },
    {
      label: 'Delayed orders',
      value: Number.isFinite(delayedCount) ? String(delayedCount) : '—',
      icon: <TriangleAlert className="h-5 w-5" />,
      hint: `Beyond ${DELAY_THRESHOLD_MINUTES} min`,
    },
  ];

  const markers: MapMarker[] = [];
  for (const order of activeOrders) {
    if (Number.isFinite(order.deliveryLat) && Number.isFinite(order.deliveryLng)) {
      markers.push({
        id: `order-${order.id}`,
        lat: order.deliveryLat as number,
        lng: order.deliveryLng as number,
        label: `Order #${order.id} — ${statusLabel(order.status)}`,
        kind: 'destination',
      });
    }
  }

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        title="Operations control room"
        description="Live delivery monitoring across every order and rider in the system."
        action={
          <div className="flex items-center gap-3">
            {lastUpdated && (
              <span className="hidden text-xs text-muted-foreground sm:inline">
                Updated {lastUpdated.toLocaleTimeString()}
              </span>
            )}
            <Button variant="outline" size="sm" onClick={load}>
              <RefreshCw className="mr-1.5 h-4 w-4" /> Refresh
            </Button>
          </div>
        }
      />

      {error && (
        <div className="mb-4 rounded-xl border border-destructive/25 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          {error}
        </div>
      )}

      {/* KPI cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => (
          <Card key={card.label} className="shadow-card">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  {card.icon}
                </span>
                {card.label === 'Delayed orders' && Number(delayedCount) > 0 && (
                  <span className="relative flex h-2.5 w-2.5">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-destructive opacity-75" />
                    <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-destructive" />
                  </span>
                )}
              </div>
              <p className="mt-3 font-display text-3xl font-extrabold tracking-tight">{card.value}</p>
              <p className="text-sm font-medium text-foreground/80">{card.label}</p>
              {card.hint && <p className="mt-0.5 text-xs text-muted-foreground">{card.hint}</p>}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Live map */}
      <Card className="mt-6 overflow-hidden shadow-card">
        <CardContent className="p-0">
          <div className="flex items-center justify-between border-b border-border px-5 py-4">
            <h2 className="flex items-center gap-2 font-display text-base font-bold">
              <Satellite className="h-4 w-4 text-primary" /> Live fleet map
            </h2>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
              <Radio className="h-3 w-3" />
              {markers.length > 0 ? `${markers.length} active positions` : 'Awaiting live positions'}
            </span>
          </div>
          {markers.length > 0 ? (
            <div className="h-[420px] w-full">
              <LiveMap markers={markers} zoom={12} />
            </div>
          ) : (
            <div className="flex h-64 flex-col items-center justify-center gap-2 px-6 text-center">
              <Satellite className="h-8 w-8 text-muted-foreground/60" />
              <p className="text-sm font-medium">No live positions yet</p>
              <p className="max-w-sm text-xs text-muted-foreground">
                Active deliveries with coordinates appear here as soon as the dispatch engine
                reports them. The map never shows simulated data.
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Active orders board */}
      <div className="mt-6">
        <h2 className="mb-3 font-display text-lg font-bold">Active deliveries</h2>
        {orders.length === 0 ? (
          <EmptyState
            icon={<Clock className="h-10 w-10" />}
            title="No active deliveries to monitor"
            description="When orders stream in from the API they show up here with status and delay insight. The backend currently exposes per-order lookup rather than a list."
          />
        ) : (
          <div className="space-y-3">
            {orders.map((order) => {
              const elapsed = minutesSince(order.placedAt ?? order.createdAt);
              const delayed =
                elapsed !== null && elapsed > DELAY_THRESHOLD_MINUTES && !['DELIVERED', 'CANCELLED'].includes(String(order.status));
              return (
                <Card key={order.id} className={`shadow-card ${delayed ? 'border-destructive/30' : ''}`}>
                  <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
                    <div className="min-w-0">
                      <p className="font-mono text-xs text-muted-foreground">#{order.id}</p>
                      <p className="truncate text-sm font-semibold">
                        {order.restaurantName ?? 'Restaurant'} → {order.deliveryAddress ?? 'Customer'}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      {delayed && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-destructive/10 px-2.5 py-0.5 text-xs font-semibold text-destructive">
                          <TriangleAlert className="h-3 w-3" /> Delayed {elapsed} min
                        </span>
                      )}
                      <StatusBadge status={order.status} />
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
