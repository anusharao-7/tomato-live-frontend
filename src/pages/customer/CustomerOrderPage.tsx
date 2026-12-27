import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { PageHeader } from '../../components/shared/DashboardShell';
import { EmptyState, NotConnectedState } from '../../components/shared/States';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { useAuth } from '../../contexts/AuthContext';
import { orderService, type PlaceOrderPayload } from '../../services/api';
import { ApiError } from '../../services/client';
import type { Order } from '../../services/types';

interface CartLine {
  name: string;
  quantity: number;
  price: number;
}

interface RestaurantOption {
  id: string;
  name: string;
  lat: number;
  lng: number;
}

const RESTAURANTS: RestaurantOption[] = [
  {
    id: '22222222-2222-2222-2222-222222222222',
    name: 'Tomato Test Restaurant',
    lat: 15.4589,
    lng: 75.0078,
  },
];

/**
 * Registered restaurants the customer can order from. Coordinates seed the
 * backend's dispatch; the live tracking page will use real API positions once
 * the order exists.
 */
export function useRestaurants(): RestaurantOption[] {
  return RESTAURANTS;
}

export function CustomerOrderPage() {
  const { userId, user } = useAuth();
  const navigate = useNavigate();
  const [restaurantId, setRestaurantId] = useState(RESTAURANTS[0].id);
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [itemName, setItemName] = useState('');
  const [itemPrice, setItemPrice] = useState('');
  const [cart, setCart] = useState<CartLine[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [notConnected, setNotConnected] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const restaurant = RESTAURANTS.find((entry) => entry.id === restaurantId)!;
  const total = cart.reduce((sum, line) => sum + line.price * line.quantity, 0);

  const addLine = () => {
    const price = Number(itemPrice);
    if (!itemName.trim()) {
      setError('Give the item a name first.');
      return;
    }
    if (!Number.isFinite(price) || price <= 0) {
      setError('Enter a valid price for the item.');
      return;
    }
    setError(null);
    setCart((lines) => [...lines, { name: itemName.trim(), quantity: 1, price }]);
    setItemName('');
    setItemPrice('');
  };

  const removeLine = (index: number) => {
    setCart((lines) => lines.filter((_, i) => i !== index));
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setNotConnected(false);
    if (cart.length === 0) {
      setError('Add at least one item to your order.');
      return;
    }
    if (!deliveryAddress.trim()) {
      setError('Please enter the delivery address.');
      return;
    }
    setSubmitting(true);
    try {
      const payload: PlaceOrderPayload = {
  restaurantId,
  total,
  deliveryAddress: deliveryAddress.trim(),
  deliveryLatitude: restaurant.lat,
  deliveryLongitude: restaurant.lng,
};
      const idempotencyKey = crypto.randomUUID();
      const order: Order = await orderService.placeOrder(payload, idempotencyKey);
      const newId = order?.id;
      if (newId) {
        navigate(`/app/orders/${encodeURIComponent(newId)}`);
      } else {
        navigate('/app/orders');
      }
    } catch (err) {
      if (err instanceof ApiError && err.message.includes('Cannot reach the server')) {
        setNotConnected(true);
      }
      setError(err instanceof ApiError ? err.message : 'Could not place the order. Try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (notConnected) {
    return (
      <div className="mx-auto max-w-4xl">
        <PageHeader title="Place an order" description="Order from a restaurant and track it live." />
        <NotConnectedState description="The order could not be sent because the Spring Boot API is unreachable." />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title={`Hungry, ${user?.name?.split(' ')[0] ?? 'there'}?`}
        description="Build your order and watch it go from kitchen to door, live."
      />

      <form onSubmit={handleSubmit} className="space-y-6">
        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-destructive/25 bg-destructive/5 px-4 py-3 text-sm text-destructive" role="alert">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            {error}
          </div>
        )}

        <Card className="shadow-card">
          <CardHeader>
            <CardTitle className="text-base">Restaurant</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-3">
            {RESTAURANTS.map((option) => (
              <button
                key={option.id}
                type="button"
                onClick={() => setRestaurantId(option.id)}
                className={`rounded-xl border p-4 text-left transition-all ${
                  option.id === restaurantId
                    ? 'border-primary bg-accent shadow-sm'
                    : 'border-border hover:border-primary/40'
                }`}
              >
                <p className="font-semibold">{option.name}</p>
                <p className="mt-1 text-xs text-muted-foreground">Partner restaurant</p>
              </button>
            ))}
          </CardContent>
        </Card>

        <Card className="shadow-card">
          <CardHeader>
            <CardTitle className="text-base">Items</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="flex-1 space-y-1.5">
                <Label htmlFor="itemName">Item</Label>
                <Input
                  id="itemName"
                  placeholder="Margherita pizza"
                  value={itemName}
                  onChange={(event) => setItemName(event.target.value)}
                />
              </div>
              <div className="w-full space-y-1.5 sm:w-32">
                <Label htmlFor="itemPrice">Price</Label>
                <Input
                  id="itemPrice"
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="12.50"
                  value={itemPrice}
                  onChange={(event) => setItemPrice(event.target.value)}
                />
              </div>
              <Button type="button" variant="secondary" onClick={addLine} className="h-10">
                <Plus className="mr-1 h-4 w-4" /> Add
              </Button>
            </div>

            {cart.length === 0 ? (
              <EmptyState
                className="py-8"
                icon={<ShoppingBag className="h-8 w-8" />}
                title="Your cart is empty"
                description="Add items above to build your order."
              />
            ) : (
              <ul className="divide-y divide-border rounded-xl border border-border">
                {cart.map((line, index) => (
                  <li key={`${line.name}-${index}`} className="flex items-center justify-between px-4 py-3">
                    <div>
                      <p className="text-sm font-medium">{line.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {line.quantity} × ${line.price.toFixed(2)}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-semibold">
                        ${(line.quantity * line.price).toFixed(2)}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeLine(index)}
                        className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                        aria-label={`Remove ${line.name}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </li>
                ))}
                <li className="flex items-center justify-between bg-muted/50 px-4 py-3">
                  <span className="text-sm font-semibold">Total</span>
                  <span className="font-display text-base font-bold text-primary">${total.toFixed(2)}</span>
                </li>
              </ul>
            )}
          </CardContent>
        </Card>

        <Card className="shadow-card">
          <CardHeader>
            <CardTitle className="text-base">Delivery</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <Label htmlFor="address">Delivery address</Label>
            <Input
              id="address"
              placeholder="Street, number, apartment, city"
              value={deliveryAddress}
              onChange={(event) => setDeliveryAddress(event.target.value)}
            />
            <p className="text-xs text-muted-foreground">Rider id for this session: {userId ?? 'unknown'}</p>
          </CardContent>
        </Card>

        <Button type="submit" size="lg" className="w-full sm:w-auto sm:px-10" disabled={submitting}>
          {submitting ? 'Placing order…' : `Place order · $${total.toFixed(2)}`}
        </Button>
      </form>
    </div>
  );
}
