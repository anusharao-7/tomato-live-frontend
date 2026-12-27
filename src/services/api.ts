
import { apiGet, apiPost, API_BASE_URL, getStoredToken, ApiError } from './client';
import type {
  AuthResponse,
  DeliveryOffer,
  LiveTrackingEvent,
  OperationsStats,
  Order,
  OrderStatus,
  RiderLocation,
  SupportAnswer,
} from './types';

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  role?: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface PlaceOrderPayload {
  restaurantId: string;
  total: number;
  deliveryAddress: string;
  deliveryLatitude: number;
  deliveryLongitude: number;
}

export const authService = {
  async register(payload: RegisterPayload): Promise<AuthResponse> {
    return apiPost<AuthResponse>('/api/auth/register', {
      ...payload,
      role: 'CUSTOMER',
    });
  },

  async login(payload: LoginPayload): Promise<AuthResponse> {
    return apiPost<AuthResponse>('/api/auth/login', payload);
  },
};

export const orderService = {
  async placeOrder(payload: PlaceOrderPayload, idempotencyKey: string): Promise<Order> {
    return apiPost<Order>('/api/orders', payload, { 'Idempotency-Key': idempotencyKey });
  },
  async getOrder(id: string): Promise<Order> {
    return apiGet<Order>(`/api/orders/${encodeURIComponent(id)}`);
  },
  async updateStatus(id: string, status: OrderStatus | string): Promise<Order> {
    return apiPost<Order>(`/api/orders/${encodeURIComponent(id)}/status`, { status });
  },
};

export const riderService = {
  async getOffers(riderId: string): Promise<DeliveryOffer[]> {
    const data = await apiGet<DeliveryOffer[] | { offers?: DeliveryOffer[] }>(
      `/api/riders/${encodeURIComponent(riderId)}/offers`
    );
    if (Array.isArray(data)) return data;
    return data?.offers ?? [];
  },
  async acceptOffer(riderId: string, offerId: string): Promise<unknown> {
    return apiPost(`/api/riders/${encodeURIComponent(riderId)}/offers/${encodeURIComponent(offerId)}/accept`);
  },
  async submitLocation(riderId: string, location: RiderLocation): Promise<unknown> {
    return apiPost(`/api/riders/${encodeURIComponent(riderId)}/location`, location);
  },
};

export const supportService = {
  async ask(orderId: string, question: string): Promise<SupportAnswer> {
    return apiPost<SupportAnswer>('/api/support/ask', {
      orderId,
      question,
    });
  },
};

export const operationsService = {
  async getStats(): Promise<OperationsStats> {
    return apiGet<OperationsStats>('/api/operations/stats');
  },
};

/**
 * Fetch-based SSE for `/api/orders/{id}/track`. The browser's EventSource
 * cannot attach an Authorization header, so we stream the response body and
 * parse `event:`/`data:` frames ourselves.
 */
export function trackOrder(
  orderId: string,
  handlers: {
    onEvent?: (event: LiveTrackingEvent) => void;
    onError?: (error: ApiError) => void;
    onClose?: () => void;
  },
  signal?: AbortSignal
): () => void {
  const controller = new AbortController();
  const abort = () => controller.abort();
  if (signal) {
    if (signal.aborted) abort();
    else signal.addEventListener('abort', abort, { once: true });
  }

  (async () => {
    try {
      const token = getStoredToken();
      const response = await fetch(
        `${API_BASE_URL}/api/orders/${encodeURIComponent(orderId)}/track`,
        {
          headers: {
            Accept: 'text/event-stream',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          signal: controller.signal,
        }
      );

      if (!response.ok || !response.body) {
        handlers.onError?.(
          new ApiError(`Live tracking unavailable (${response.status})`, response.status)
        );
        handlers.onClose?.();
        return;
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';


const handleFrame = (frame: string) => {
  let eventName = 'message';
  const dataLines: string[] = [];

  for (const line of frame.split(/\r?\n/)) {
    if (line.startsWith('event:')) {
      eventName = line.slice(6).trim();
    } else if (line.startsWith('data:')) {
      dataLines.push(line.slice(5).trimStart());
    }
  }

  if (dataLines.length === 0) return;

  const raw = dataLines.join('\n');
  if (raw === '[DONE]') return;

  try {
    const parsed = JSON.parse(raw) as LiveTrackingEvent;

    if (eventName === 'rider-location') {
      handlers.onEvent?.({
        ...parsed,
        type: eventName,
        riderLocation: {
          riderId: parsed.riderId,
          lat: Number(parsed.latitude),
          lng: Number(parsed.longitude),
          timestamp: parsed.timestamp,
        },
      });
      return;
    }

    if (eventName === 'order-snapshot') {
      handlers.onEvent?.({
        ...parsed,
        type: eventName,
        order: {
          id: parsed.orderId ?? orderId,
          status: parsed.status,
          riderId: parsed.riderId,
        },
        orderStatus: parsed.status,
      });
      return;
    }

    if (eventName === 'order-status') {
      handlers.onEvent?.({
        ...parsed,
        type: eventName,
        orderStatus: parsed.status,
      });
      return;
    }

    handlers.onEvent?.({
      ...parsed,
      type: parsed.type ?? eventName,
    });
  } catch {
    handlers.onEvent?.({
      type: eventName,
      message: raw,
    });
  }
};

for (;;) {
  const { done, value } = await reader.read();

  if (done) {
    buffer += decoder.decode();
    break;
  }

  buffer += decoder.decode(value, { stream: true });

  let boundary = buffer.search(/\r?\n\r?\n/);

  while (boundary !== -1) {
    const frame = buffer.slice(0, boundary);
    const separator = buffer.slice(boundary).match(/^\r?\n\r?\n/)?.[0] ?? '\n\n';

    handleFrame(frame);
    buffer = buffer.slice(boundary + separator.length);

    boundary = buffer.search(/\r?\n\r?\n/);
  }
}

if (buffer.trim()) {
  handleFrame(buffer);
}


      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        let boundary = buffer.indexOf('\n\n');
        while (boundary !== -1) {
          handleFrame(buffer.slice(0, boundary));
          buffer = buffer.slice(boundary + 2);
          boundary = buffer.indexOf('\n\n');
        }
      }
      handlers.onClose?.();
    } catch (error) {
      if (controller.signal.aborted) return;
      handlers.onError?.(
        error instanceof ApiError
          ? error
          : new ApiError('Lost connection to live tracking')
      );
      handlers.onClose?.();
    }
  })();

  return abort;
}

/** Best-effort current rider id from the stored session. */
export function currentUserId(): string | null {
  try {
    const token = getStoredToken();
    if (!token) return null;
    const payloadPart = token.split('.')[1];
    if (!payloadPart) return null;
    const json = atob(payloadPart.replace(/-/g, '+').replace(/_/g, '/'));
    const payload = JSON.parse(json) as { sub?: string; id?: string; userId?: string };
    return payload.sub ?? payload.userId ?? payload.id ?? null;
  } catch {
    return null;
  }
}
