# Tomato Live — Frontend

Real-time food delivery and rider dispatch frontend. Every order, every rider — live.

Built with React, TypeScript, Vite, Tailwind CSS, shadcn/ui, React Router, Axios and Leaflet (OpenStreetMap maps).

## Requirements

- Node.js 18+
- A running Tomato Live backend (Spring Boot REST API)

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Configure the backend URL:

   ```bash
   cp .env.example .env
   ```

   Then edit `.env` and point `VITE_API_BASE_URL` at your backend, e.g.:

   ```
   VITE_API_BASE_URL=http://localhost:8080
   ```

3. Start the dev server:

   ```bash
   npm run dev
   ```

4. For a production build:

   ```bash
   npm run build
   npm run preview
   ```

## Connecting to the backend

The frontend talks to the existing Spring Boot API — no backend changes needed.

- Base URL comes from `VITE_API_BASE_URL` (defaults to `http://localhost:8080` when unset).
- Responses use the `{ success, message, data, timestamp }` envelope; the client unwraps `data` automatically when present.
- JWT: after login or registration the token is stored client-side and attached as `Authorization: Bearer <token>` to every protected call. Expired sessions (401/403) clear the session and redirect to the login page.
- Live tracking uses Server-Sent Events on `GET /api/orders/{id}/track` with the JWT attached via a fetch-based stream (browser `EventSource` cannot send Authorization headers).
- CORS: allow the frontend origin (e.g. `http://localhost:5173`) from your backend, including the `Authorization` and `Idempotency-Key` headers.

### Endpoints used

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/api/auth/register` | Customer registration |
| POST | `/api/auth/login` | Login (returns JWT) |
| POST | `/api/orders` | Place order (`Idempotency-Key` header) |
| GET | `/api/orders/{id}` | Fetch order |
| GET | `/api/orders/{id}/track` | SSE live tracking |
| POST | `/api/orders/{id}/status` | Update order status |
| GET | `/api/riders/{id}/offers` | Rider delivery offers |
| POST | `/api/riders/{id}/offers/{offerId}/accept` | Accept offer |
| POST | `/api/riders/{id}/location` | Submit rider location |
| POST | `/api/support/ask` | Support assistant |
| POST | `/api/payments/webhook` | Backend-only webhook (never called from the frontend) |

## Features by role

- **Customer** — place orders, order history, live status timeline, live rider map, ETA, support assistant.
- **Restaurant** — incoming order board, accept/preparing/READY flow, active vs completed tabs.
- **Rider** — online/offline toggle, delivery offers with countdown timers, active delivery with map and status updates, location updates, session delivery history.
- **Operations** — KPI cards (total orders, active deliveries, available riders, delayed orders), live fleet map, delivery monitoring.

The interface never fabricates orders, riders or positions: if the backend is unreachable you'll see a clear "Not connected" state, and empty data shows empty states.

## Project structure

```
src/
  components/
    shared/        Dashboard shell, live map, timeline, states
    ui/            shadcn/ui primitives
  contexts/        Auth context (JWT session, role handling)
  pages/           Landing, auth, customer, restaurant, rider, operations
  services/        Axios client, typed API services, SSE tracking
```
