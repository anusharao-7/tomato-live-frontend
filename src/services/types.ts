
/** Response envelope used by the Spring Boot backend. */
export interface ApiEnvelope<T> {
  success: boolean;
  message: string | null;
  data: T;
  timestamp: string;
}

export type UserRole = 'CUSTOMER' | 'RESTAURANT' | 'RIDER' | 'ADMIN';

export interface AuthUser {
  id: string;
  name?: string;
  email?: string;
  role?: UserRole;
  restaurantId?: string;
}

export interface AuthResponse {
  token: string;
  user?: AuthUser;
  [key: string]: unknown;
}

export type OrderStatus =
  | 'PLACED'
  | 'CONFIRMED'
  | 'PREPARING'
  | 'ACCEPTED'
  | 'READY'
  | 'PICKED_UP'
  | 'DISPATCHED'
  | 'DELIVERED'
  | 'CANCELLED';

export interface OrderItem {
  name?: string;
  quantity?: number;
  price?: number;
  [key: string]: unknown;
}

export interface RiderLocation {
  lat: number;
  lng: number;
  latitude?: number;
  longitude?: number;
  riderId?: string;
  timestamp?: string;
  [key: string]: unknown;
}

export interface Order {
  id: string;
  status?: OrderStatus | string;
  customerName?: string;
  customerEmail?: string;
  restaurantId?: string;
  restaurantName?: string;
  riderId?: string;
  riderName?: string;
  items?: OrderItem[];
  total?: number;
  deliveryAddress?: string;
  deliveryLat?: number;
  deliveryLng?: number;
  restaurantLat?: number;
  restaurantLng?: number;
  estimatedDeliveryMinutes?: number;
  placedAt?: string;
  createdAt?: string;
  updatedAt?: string;
  [key: string]: unknown;
}

export interface DeliveryOffer {
  id: string;
  orderId?: string;
  restaurantName?: string;
  pickupAddress?: string;
  deliveryAddress?: string;
  distanceKm?: number;
  payout?: number;
  expiresAt?: string;
  createdAt?: string;
  [key: string]: unknown;
}

export interface RiderProfile {
  id: string;
  name?: string;
  online?: boolean;
  available?: boolean;
  currentLat?: number;
  currentLng?: number;
  [key: string]: unknown;
}

export interface OperationsStats {
  totalOrders?: number;
  activeDeliveries?: number;
  availableRiders?: number;
  delayedOrders?: number;
  [key: string]: unknown;
}

/** Matches the Spring Boot TrackingService SSE event payloads. */
export interface LiveTrackingEvent {
  type?: 'order-snapshot' | 'order-status' | 'rider-location' | string;

  // Backend OrderSnapshot and StatusUpdate fields
  orderId?: string;
  status?: OrderStatus | string;
  riderId?: string;
  timestamp?: string;

  // Backend LocationUpdate fields
  latitude?: number;
  longitude?: number;

  // Frontend compatibility fields
  order?: Order;
  orderStatus?: OrderStatus | string;
  riderLocation?: RiderLocation;
  estimatedDeliveryMinutes?: number;
  message?: string;

  [key: string]: unknown;
}

export interface SupportAnswer {
  orderId: string;
  orderStatus: string;
  paymentStatus: string;
  answer: string;
  delayReason: string | null;
  estimatedDeliveryAt: string | null;
}

/** Extracts the payload from the envelope, or the raw body when no envelope is present. */
export function unwrap<T>(body: unknown): T {
  if (
    body &&
    typeof body === 'object' &&
    'data' in body &&
    ('success' in body || 'timestamp' in body)
  ) {
    return (body as ApiEnvelope<T>).data;
  }
  return body as T;
}
