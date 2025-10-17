import { Registry, Counter, Gauge, Histogram } from 'prom-client';

// Create a custom registry
export const register = new Registry();

// Metrics
export const totalOrders = new Counter({
  name: 'orderbook_total_orders',
  help: 'Total number of orders placed',
  labelNames: ['pair', 'side'],
  registers: [register],
});

export const activeOrders = new Gauge({
  name: 'orderbook_active_orders',
  help: 'Number of currently active orders',
  labelNames: ['pair'],
  registers: [register],
});

export const cancelledOrders = new Counter({
  name: 'orderbook_cancelled_orders',
  help: 'Total number of cancelled orders',
  labelNames: ['pair'],
  registers: [register],
});

export const ordersPerSecond = new Counter({
  name: 'orderbook_orders_per_second',
  help: 'Rate of orders being placed',
  labelNames: ['pair'],
  registers: [register],
});

export const apiLatency = new Histogram({
  name: 'orderbook_api_latency_ms',
  help: 'API endpoint latency in milliseconds',
  labelNames: ['method', 'endpoint', 'status'],
  buckets: [1, 5, 10, 25, 50, 100, 250, 500, 1000],
  registers: [register],
});

export const websocketConnections = new Gauge({
  name: 'orderbook_websocket_connections',
  help: 'Number of active WebSocket connections',
  registers: [register],
});

export const websocketMessages = new Counter({
  name: 'orderbook_websocket_messages_sent',
  help: 'Total number of WebSocket messages sent',
  labelNames: ['pair'],
  registers: [register],
});

// Helper function to record API latency
export const recordApiLatency = (
  method: string,
  endpoint: string,
  status: number,
  duration: number
): void => {
  apiLatency.labels(method, endpoint, status.toString()).observe(duration);
};
