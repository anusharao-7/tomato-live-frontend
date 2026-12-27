import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Clock, Headphones, MapPin, Send, Radio } from 'lucide-react';
import { PageHeader } from '../../components/shared/DashboardShell';
import { LoadingState, NotConnectedState, EmptyState } from '../../components/shared/States';
import { OrderTimeline, StatusBadge, statusLabel } from '../../components/shared/OrderTimeline';
import { LiveMap, type MapMarker } from '../../components/shared/LiveMap';
import { Button } from '../../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Input } from '../../components/ui/input';
import { orderService, supportService, trackOrder } from '../../services/api';
import { ApiError } from '../../services/client';
import type { LiveTrackingEvent, Order, RiderLocation } from '../../services/types';

interface ChatMessage {
  from: 'you' | 'assistant';
  text: string;
}

export function CustomerOrderDetailPage() {
  const { orderId } = useParams<{ orderId: string }>();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [notConnected, setNotConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [liveStatus, setLiveStatus] = useState<string | null>(null);
  const [riderLocation, setRiderLocation] = useState<RiderLocation | null>(null);
  const [etaMinutes, setEtaMinutes] = useState<number | null>(null);
  const [streamStatus, setStreamStatus] = useState<'connecting' | 'live' | 'offline'>('connecting');

  const [question, setQuestion] = useState('');
  const [chat, setChat] = useState<ChatMessage[]>([]);
  const [asking, setAsking] = useState(false);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const loadOrder = useCallback(async () => {
    if (!orderId) return;
    setLoading(true);
    setError(null);
    try {
      const data = await orderService.getOrder(orderId);
      setOrder(data);
      if (data?.status) setLiveStatus(data.status);
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        setError('This order could not be found.');
      } else if (err instanceof ApiError && err.message.includes('Cannot reach the server')) {
        setNotConnected(true);
      } else {
        setError(err instanceof ApiError ? err.message : 'Could not load this order.');
      }
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  useEffect(() => {
    if (!orderId) return;
    const stop = trackOrder(
      orderId,
      {
        onEvent: (event: LiveTrackingEvent) => {
          setStreamStatus('live');
          if (event.order?.status) setLiveStatus(event.order.status);
          if (event.orderStatus) setLiveStatus(event.orderStatus);
          if (event.riderLocation) setRiderLocation(event.riderLocation);
          if (typeof event.estimatedDeliveryMinutes === 'number') {
            setEtaMinutes(event.estimatedDeliveryMinutes);
          }
          if (event.order && Object.keys(event.order).length > 1) {
            setOrder((current) => ({ ...(current ?? {}), ...event.order }) as Order);
          }
        },
        onError: () => setStreamStatus('offline'),
        onClose: () => setStreamStatus((current) => (current === 'live' ? 'offline' : current)),
      }
    );
    return stop;
  }, [orderId]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chat]);

    const askSupport = async () => {
    const text = question.trim();

    if (!text || !orderId || asking) return;

    setChat((messages) => [...messages, { from: 'you', text }]);
    setQuestion('');
    setAsking(true);

    try {
      const answer = await supportService.ask(orderId, text);

      setChat((messages) => [
        ...messages,
        {
          from: 'assistant',
          text: answer.answer || 'I could not find an answer for this order.',
        },
      ]);
    } catch (error) {
      setChat((messages) => [
        ...messages,
        {
          from: 'assistant',
          text: 'Support is unavailable right now. Please try again in a moment.',
        },
      ]);
    } finally {
      setAsking(false);
    }
  };

  if (loading) return <LoadingState label="Loading order…" />;

  if (notConnected) {
    return (
      <div className="mx-auto max-w-4xl">
        <PageHeader title="Order tracking" />
        <NotConnectedState />
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="mx-auto max-w-4xl">
        <PageHeader title="Order tracking" />
        <EmptyState
          title={error ? 'Order unavailable' : 'Order not found'}
          description={error ?? 'This order may have been removed or belongs to another account.'}
          action={
            <Button variant="outline" asChild>
              <Link to="/app/orders">
                <ArrowLeft className="mr-1.5 h-4 w-4" /> Back to my orders
              </Link>
            </Button>
          }
        />
      </div>
    );
  }

  const status = liveStatus ?? order.status;
  const rider: MapMarker | null =
    riderLocation && Number.isFinite(riderLocation.lat) && Number.isFinite(riderLocation.lng)
      ? { id: 'rider', lat: riderLocation.lat, lng: riderLocation.lng, label: 'Your rider', kind: 'rider' }
      : null;
  const restaurantMarker: MapMarker | null =
    Number.isFinite(order.restaurantLat) && Number.isFinite(order.restaurantLng)
      ? {
          id: 'restaurant',
          lat: order.restaurantLat as number,
          lng: order.restaurantLng as number,
          label: order.restaurantName ?? 'Restaurant',
          kind: 'restaurant',
        }
      : null;
  const destinationMarker: MapMarker | null =
    Number.isFinite(order.deliveryLat) && Number.isFinite(order.deliveryLng)
      ? {
          id: 'destination',
          lat: order.deliveryLat as number,
          lng: order.deliveryLng as number,
          label: 'Delivery address',
          kind: 'destination',
        }
      : null;

  const markers = [restaurantMarker, destinationMarker, rider].filter(Boolean) as MapMarker[];
  const polyline =
    restaurantMarker && destinationMarker
      ? [restaurantMarker, destinationMarker].map((marker) => ({ lat: marker.lat, lng: marker.lng }))
      : undefined;

  return (
    <div className="mx-auto max-w-5xl">
      <div className="mb-6">
        <Link
          to="/app/orders"
          className="mb-3 inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> My orders
        </Link>
        <PageHeader
          title={`Order #${order.id}`}
          description={order.restaurantName ? `From ${order.restaurantName}` : undefined}
          action={
            <div className="flex items-center gap-3">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                  streamStatus === 'live'
                    ? 'bg-emerald-50 text-emerald-700'
                    : streamStatus === 'connecting'
                      ? 'bg-amber-50 text-amber-700'
                      : 'bg-muted text-muted-foreground'
                }`}
              >
                <Radio className="h-3 w-3" />
                {streamStatus === 'live' ? 'Live' : streamStatus === 'connecting' ? 'Connecting…' : 'Reconnecting…'}
              </span>
              <StatusBadge status={status} />
            </div>
          }
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        {/* Map + timeline */}
        <div className="space-y-6 lg:col-span-3">
          <Card className="overflow-hidden shadow-card">
            <CardHeader className="flex-row items-center justify-between pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <MapPin className="h-4 w-4 text-primary" /> Live rider location
              </CardTitle>
              {etaMinutes !== null && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary">
                  <Clock className="h-3.5 w-3.5" /> ETA {etaMinutes} min
                </span>
              )}
            </CardHeader>
            <CardContent className="p-0">
              {markers.length > 0 ? (
                <div className="h-80 w-full sm:h-96">
                  <LiveMap markers={markers} polyline={polyline} zoom={14} />
                </div>
              ) : (
                <div className="flex h-56 items-center justify-center px-6 text-center text-sm text-muted-foreground">
                  Live location appears here once the backend streams rider positions for this order.
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="shadow-card">
            <CardHeader className="pb-4">
              <CardTitle className="text-base">Status timeline</CardTitle>
            </CardHeader>
            <CardContent>
              <OrderTimeline status={status} />
              {etaMinutes !== null && (
                <p className="mt-4 rounded-xl bg-muted/60 px-4 py-3 text-sm">
                  Estimated delivery:{' '}
                  <strong className="text-primary">{etaMinutes} minutes</strong> after dispatch.
                </p>
              )}
            </CardContent>
          </Card>

          {Array.isArray(order.items) && order.items.length > 0 && (
            <Card className="shadow-card">
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Order items</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="divide-y divide-border rounded-xl border border-border">
                  {order.items.map((item, index) => (
                    <li key={index} className="flex items-center justify-between px-4 py-2.5 text-sm">
                      <span>
                        {item.quantity ?? 1} × {item.name ?? 'Item'}
                      </span>
                      {typeof item.price === 'number' && (
                        <span className="font-medium">${((item.price ?? 0) * (item.quantity ?? 1)).toFixed(2)}</span>
                      )}
                    </li>
                  ))}
                </ul>
                {typeof order.total === 'number' && (
                  <div className="mt-3 flex justify-between px-1 text-sm font-bold">
                    <span>Total</span>
                    <span className="text-primary">${order.total.toFixed(2)}</span>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>

        {/* Support assistant */}
        <div className="lg:col-span-2">
          <Card className="sticky top-6 flex h-[560px] flex-col shadow-card">
            <CardHeader className="border-b border-border pb-4">
              <CardTitle className="flex items-center gap-2 text-base">
                <Headphones className="h-4 w-4 text-primary" /> Order support
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-1 flex-col gap-3 p-4">
              <div className="flex-1 space-y-3 overflow-y-auto pr-1">
                {chat.length === 0 && (
                  <div className="flex h-full flex-col items-center justify-center gap-2 text-center">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-accent text-primary">
                      <Headphones className="h-5 w-5" />
                    </span>
                    <p className="text-sm font-medium">Need help with this order?</p>
                    <p className="max-w-[240px] text-xs text-muted-foreground">
                      Ask about delays, wrong items, or anything else — the support assistant answers live.
                    </p>
                  </div>
                )}
                {chat.map((message, index) => (
                  <div
                    key={index}
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                      message.from === 'you'
                        ? 'ml-auto bg-primary text-primary-foreground'
                        : 'bg-muted text-foreground'
                    }`}
                  >
                    {message.text}
                  </div>
                ))}
                {asking && (
                  <div className="max-w-[85%] rounded-2xl bg-muted px-3.5 py-2.5 text-sm text-muted-foreground">
                    Thinking…
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  askSupport();
                }}
                className="flex gap-2"
              >
                <Input
                  value={question}
                  onChange={(event) => setQuestion(event.target.value)}
                  placeholder="Ask about your order…"
                  aria-label="Support question"
                />
                <Button type="submit" size="icon" disabled={asking || !question.trim()} aria-label="Send">
                  <Send className="h-4 w-4" />
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>

      <p className="mt-6 text-center text-xs text-muted-foreground">
        Current status: {statusLabel(status)}
      </p>
    </div>
  );
}
