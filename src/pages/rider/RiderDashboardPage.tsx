import { useCallback, useEffect, useRef, useState } from 'react';
import { Bike, CircleDot, History, MapPin, Navigation, RefreshCw, Timer, TriangleAlert } from 'lucide-react';import { PageHeader } from '../../components/shared/DashboardShell';
import { EmptyState, LoadingState, NotConnectedState } from '../../components/shared/States';
import { StatusBadge, statusLabel } from '../../components/shared/OrderTimeline';
import { LiveMap, type MapMarker } from '../../components/shared/LiveMap';
import { Button } from '../../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Label } from '../../components/ui/label';
import { Input } from '../../components/ui/input';
import { Switch } from '../../components/ui/switch';
import { useAuth } from '../../contexts/AuthContext';
import { orderService, riderService, currentUserId } from '../../services/api';
import { ApiError } from '../../services/client';
import type { DeliveryOffer, Order, RiderLocation } from '../../services/types';

function useCountdown(expiresAt: string | undefined): string | null {
  const [remaining, setRemaining] = useState<number | null>(() =>
    expiresAt ? Math.max(0, new Date(expiresAt).getTime() - Date.now()) : null
  );
  useEffect(() => {
    if (!expiresAt) return;
    const target = new Date(expiresAt).getTime();
    if (!Number.isFinite(target)) return;
    const tick = () => setRemaining(Math.max(0, target - Date.now()));
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [expiresAt]);
  if (remaining === null) return null;
  const seconds = Math.floor(remaining / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

function OfferCountdown({ expiresAt }: { expiresAt: string | undefined }) {
  const remaining = useCountdown(expiresAt);
  if (!remaining) return null;
  const expired = remaining === '0:00';
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-mono text-xs font-semibold ${
        expired ? 'bg-muted text-muted-foreground' : 'bg-destructive/10 text-destructive'
      }`}
    >
      <Timer className="h-3 w-3" />
      {expired ? 'Expired' : remaining}
    </span>
  );
}

export function RiderDashboardPage() {
  const { user } = useAuth();
  const riderId = user?.id && user.id !== '' ? user.id : currentUserId();
  const [online, setOnline] = useState(false);
  const [offers, setOffers] = useState<DeliveryOffer[] | null>(null);
  const [activeOrder, setActiveOrder] = useState<Order | null>(null);
  const [history, setHistory] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [notConnected, setNotConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busyOfferId, setBusyOfferId] = useState<string | null>(null);
  const [locationInput, setLocationInput] = useState('');
  const [locationStatus, setLocationStatus] = useState<string | null>(null);
  const locationSentRef = useRef(false);

  const loadOffers = useCallback(async () => {
    if (!riderId) {
      setLoading(false);
      setError('No rider account found in your session. Sign in with a rider account.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await riderService.getOffers(riderId);
      setOffers(data);
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        setOffers([]);
      } else if (err instanceof ApiError && err.message.includes('Cannot reach the server')) {
        setNotConnected(true);
      } else {
        setError(err instanceof ApiError ? err.message : 'Could not load delivery offers.');
      }
    } finally {
      setLoading(false);
    }
  }, [riderId]);

  useEffect(() => {
    loadOffers();
  }, [loadOffers]);

  const acceptOffer = async (offer: DeliveryOffer) => {
    if (!riderId) return;
    setBusyOfferId(offer.id);
    setActionError(null);
    try {
      await riderService.acceptOffer(riderId, offer.id);
      setOffers((current) => (current ?? []).filter((entry) => entry.id !== offer.id));
      if (offer.orderId) {
        const order = await orderService.getOrder(offer.orderId);
        setActiveOrder(order);
      }
      locationSentRef.current = false;
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : 'Could not accept this offer.');
    } finally {
      setBusyOfferId(null);
    }
  };

  const submitLocation = async (location: RiderLocation) => {
    if (!riderId) return;
    await riderService.submitLocation(riderId, location);
  };

  const sendTypedLocation = async () => {
    const parts = locationInput.split(',').map((part) => Number(part.trim()));
    if (parts.length !== 2 || !Number.isFinite(parts[0]) || !Number.isFinite(parts[1])) {
      setLocationStatus('Enter coordinates as “lat, lng” — e.g. 41.0082, 28.9784');
      return;
    }
    setLocationStatus(null);
    try {
      await submitLocation({
        lat: parts[0],
        lng: parts[1],
        timestamp: new Date().toISOString(),
      });
      setLocationStatus('Location updated for dispatch.');
    } catch (err) {
      setLocationStatus(
        err instanceof ApiError ? err.message : 'Could not update your location.'
      );
    }
  };

  const useMyLocation = () => {
    if (!('geolocation' in navigator)) {
      setLocationStatus('This browser cannot share your location.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        submitLocation({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          timestamp: new Date().toISOString(),
        })
          .then(() => setLocationStatus('Current position sent to dispatch.'))
          .catch(() => setLocationStatus('Could not update your location.'));
      },
      () => setLocationStatus('Location permission denied. Enter coordinates manually instead.'),
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  if (loading) return <LoadingState label="Loading delivery offers…" />;

  if (notConnected) {
    return (
      <div className="mx-auto max-w-5xl">
        <PageHeader title="Rider dashboard" />
        <NotConnectedState />
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-5xl">
        <PageHeader title="Rider dashboard" />
        <EmptyState title="Rider unavailable" description={error} />
      </div>
    );
  }

  const activeMarkers: MapMarker[] = [];
  if (
    activeOrder &&
    Number.isFinite(activeOrder.restaurantLat) &&
    Number.isFinite(activeOrder.restaurantLng)
  ) {
    activeMarkers.push({
      id: 'restaurant',
      lat: activeOrder.restaurantLat as number,
      lng: activeOrder.restaurantLng as number,
      label: 'Pickup',
      kind: 'restaurant',
    });
  }
  if (
    activeOrder &&
    Number.isFinite(activeOrder.deliveryLat) &&
    Number.isFinite(activeOrder.deliveryLng)
  ) {
    activeMarkers.push({
      id: 'destination',
      lat: activeOrder.deliveryLat as number,
      lng: activeOrder.deliveryLng as number,
      label: 'Drop-off',
      kind: 'destination',
    });
  }
  const activeRoute =
    activeMarkers.length === 2
      ? activeMarkers.map((marker) => ({ lat: marker.lat, lng: marker.lng }))
      : undefined;

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        title="Rider console"
        description="Go online, grab offers before the countdown ends, and keep your position fresh."
        action={
          <Button variant="outline" size="sm" onClick={loadOffers}>
            <RefreshCw className="mr-1.5 h-4 w-4" /> Refresh offers
          </Button>
        }
      />

      {actionError && (
        <div className="mb-4 rounded-xl border border-destructive/25 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          {actionError}
        </div>
      )}

      {/* Availability */}
      <Card className="mb-6 shadow-card">
        <CardContent className="flex flex-wrap items-center justify-between gap-4 p-5">
          <div className="flex items-center gap-3">
            <span
              className={`flex h-11 w-11 items-center justify-center rounded-xl transition-colors ${
                online ? 'bg-emerald-50 text-emerald-600' : 'bg-muted text-muted-foreground'
              }`}
            >
              <Bike className="h-5 w-5" />
            </span>
            <div>
              <p className="font-semibold">{online ? 'You are online' : 'You are offline'}</p>
              <p className="text-xs text-muted-foreground">
                {online
                  ? 'Dispatch can send you delivery offers.'
                  : 'Go online to start receiving delivery offers.'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Label htmlFor="availability" className="text-sm text-muted-foreground">
              {online ? 'Online' : 'Offline'}
            </Label>
            <Switch id="availability" checked={online} onCheckedChange={setOnline} />
          </div>
        </CardContent>
      </Card>

      {/* Active delivery */}
      {activeOrder && (
        <Card className="mb-6 border-primary/30 shadow-card">
          <CardHeader className="flex-row items-center justify-between pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Navigation className="h-4 w-4 text-primary" /> Active delivery
            </CardTitle>
            <StatusBadge status={activeOrder.status} />
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl bg-muted/60 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Pickup</p>
                <p className="mt-1 text-sm font-medium">
                  {activeOrder.restaurantName ?? 'Restaurant'}
                </p>
                {activeOrder.deliveryAddress && (
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Drop-off: {activeOrder.deliveryAddress}
                  </p>
                )}
              </div>
              <div className="rounded-xl bg-muted/60 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Order</p>
                <p className="mt-1 font-mono text-sm font-medium">#{activeOrder.id}</p>
                {typeof activeOrder.total === 'number' && (
                  <p className="text-xs text-muted-foreground">
                    Total ${activeOrder.total.toFixed(2)}
                  </p>
                )}
              </div>
            </div>

            {activeMarkers.length > 0 && (
              <div className="h-64 overflow-hidden rounded-xl border border-border">
                <LiveMap markers={activeMarkers} polyline={activeRoute} zoom={14} />
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              {String(activeOrder.status) !== 'DISPATCHED' && (
                <Button
                  size="sm"
                  disabled={busyOfferId === activeOrder.id}
                  onClick={async () => {
                    setBusyOfferId(activeOrder.id);
                    try {
                      await orderService.updateStatus(activeOrder.id, 'DISPATCHED');
                      setActiveOrder({ ...activeOrder, status: 'DISPATCHED' });
                    } catch (err) {
                      setActionError(
                        err instanceof ApiError ? err.message : 'Could not start the delivery.'
                      );
                    } finally {
                      setBusyOfferId(null);
                    }
                  }}
                >
                  <Navigation className="mr-1.5 h-4 w-4" /> Start delivery
                </Button>
              )}
              <Button
                size="sm"
                variant="secondary"
                disabled={busyOfferId === activeOrder.id || String(activeOrder.status) === 'DELIVERED'}
                onClick={async () => {
                  setBusyOfferId(activeOrder.id);
                  try {
                    await orderService.updateStatus(activeOrder.id, 'DELIVERED');
                    setHistory((entries) => [{ ...activeOrder, status: 'DELIVERED' }, ...entries]);
                    setActiveOrder(null);
                  } catch (err) {
                    setActionError(
                      err instanceof ApiError ? err.message : 'Could not complete the delivery.'
                    );
                  } finally {
                    setBusyOfferId(null);
                  }
                }}
              >
                <CircleDot className="mr-1.5 h-4 w-4" /> Mark delivered
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Location updater */}
      <Card className="mb-6 shadow-card">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <MapPin className="h-4 w-4 text-primary" /> Current location
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button variant="secondary" onClick={useMyLocation} className="sm:w-44">
              <MapPin className="mr-1.5 h-4 w-4" /> Use my location
            </Button>
            <div className="flex flex-1 gap-2">
              <Input
                value={locationInput}
                onChange={(event) => setLocationInput(event.target.value)}
                placeholder="Or enter manually: 41.0082, 28.9784"
                aria-label="Coordinates"
              />
              <Button variant="outline" onClick={sendTypedLocation}>
                Send
              </Button>
            </div>
          </div>
          {locationStatus && <p className="text-xs text-muted-foreground">{locationStatus}</p>}
          {!locationSentRef.current && (
            <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
              <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
              Dispatch uses this position to route the nearest rider — keep it fresh while online.
            </p>
          )}
        </CardContent>
      </Card>

      {/* Offers */}
      <h2 className="mb-3 font-display text-lg font-bold">Available offers</h2>
      {offers === null ? null : offers.length === 0 ? (
        <EmptyState
          icon={<Bike className="h-10 w-10" />}
          title={online ? 'No offers right now' : 'You are offline'}
          description={
            online
              ? 'New delivery offers appear here with a countdown — accept before they expire.'
              : 'Go online above to start receiving offers from dispatch.'
          }
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {offers.map((offer) => (
            <Card key={offer.id} className="shadow-card transition-all hover:-translate-y-0.5 hover:shadow-cardHover">
              <CardContent className="p-5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate font-semibold">
                      {offer.restaurantName ?? 'Delivery offer'}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-muted-foreground">
                      {offer.pickupAddress ?? 'Pickup'} → {offer.deliveryAddress ?? 'Drop-off'}
                    </p>
                  </div>
                  <OfferCountdown expiresAt={offer.expiresAt} />
                </div>
                <div className="mt-3 flex items-center gap-4 text-xs text-muted-foreground">
                  {typeof offer.distanceKm === 'number' && <span>{offer.distanceKm.toFixed(1)} km</span>}
                  {typeof offer.payout === 'number' && (
                    <span className="font-semibold text-primary">${offer.payout.toFixed(2)}</span>
                  )}
                </div>
                <Button
                  className="mt-4 w-full"
                  disabled={busyOfferId === offer.id}
                  onClick={() => acceptOffer(offer)}
                >
                  {busyOfferId === offer.id ? 'Accepting…' : 'Accept offer'}
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* History */}
      <h2 className="mb-3 mt-8 flex items-center gap-2 font-display text-lg font-bold">
        <History className="h-5 w-5 text-primary" /> Delivery history
      </h2>
      {history.length === 0 ? (
        <EmptyState
          icon={<History className="h-10 w-10" />}
          title="No completed deliveries yet"
          description="Deliveries you complete in this session appear here."
        />
      ) : (
        <ul className="divide-y divide-border rounded-2xl border border-border bg-card shadow-card">
          {history.map((entry) => (
            <li key={entry.id} className="flex items-center justify-between px-5 py-3.5">
              <div>
                <p className="font-mono text-xs text-muted-foreground">#{entry.id}</p>
                <p className="text-sm font-medium">{entry.restaurantName ?? 'Delivery'}</p>
              </div>
              <span className="text-xs font-medium text-emerald-600">
                {statusLabel(entry.status)} ·{' '}
                {entry.updatedAt ? new Date(entry.updatedAt).toLocaleTimeString() : 'just now'}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
