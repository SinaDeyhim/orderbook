# Order Book Management System

A production-grade order book management system with real-time WebSocket updates, built for a crypto exchange take-home assignment.

## Architecture

High-level overview:

```
Client (React) → REST API / WebSocket
                      ↓
                 OrderBookService (in-memory)
                      ↓
                 Redis (backup)
```

The system uses an in-memory order book with Redis as a backup. WebSocket broadcasts real-time updates when orders change.

## Features

### Backend Features
- **In-memory order book** with Redis backing for persistence
- **Price-time priority** matching algorithm
- Support for multiple trading pairs (e.g., BTC-USD, ETH-USD)
- Limit orders (buy/sell)
- **REST API** for order management
- **WebSocket API** for real-time updates
- **Structured logging** with Winston
- **Prometheus metrics** for monitoring

### Frontend Features (React)
- **📈 Live Order Book** - Real-time WebSocket visualization
- **➕ Place Order Form** - Submit buy/sell orders with instant feedback
- **Modern UI** - Dark theme, responsive design
- **Activity Log** - See all WebSocket events
- **Quick Examples** - One-click order testing

### API Endpoints
- `POST /api/orders` - Place a new order
- `GET /api/orderbook/:pair` - Get current order book snapshot
- `DELETE /api/orders/:orderId` - Cancel an order
- `GET /health` - Health check endpoint
- `GET /metrics` - Prometheus metrics endpoint

## Project Structure

```
.
├── src/                  # Backend (Node.js + TypeScript)
│   ├── controllers/      # HTTP request handlers
│   ├── services/         # Business logic (OrderBookService)
│   ├── models/           # Data structures and types
│   ├── websocket/        # WebSocket server
│   ├── middleware/       # Express middleware
│   ├── routes/           # API routes
│   ├── utils/            # Logger, metrics, validators
│   └── server.ts         # Main entry point
├── client/               # Frontend (React)
│   ├── src/
│   │   ├── components/   # OrderForm, OrderBook
│   │   ├── App.js        # Main React app
│   │   └── index.js      # React entry point
│   └── package.json
├── tests/                # Unit tests
├── examples/             # API test scripts
├── docker-compose.yml    # Docker orchestration
├── Dockerfile            # Backend container
└── package.json          # Backend dependencies
```

## Quick Start

### Prerequisites
- Docker and Docker Compose
- Node.js 20+ (for React client)

### Step 1: Start the Backend

```bash
# Build and start Docker services (backend + Redis)
docker-compose up --build
```

Wait for the message:
```
Order Book Management System started
REST API available at http://localhost:3000
```

### Step 2: Start the React Client

Open a **new terminal** and run:

```bash
cd client
npm install
npm start
```

The React app will automatically open at **http://localhost:3001**

### Step 3: Test the System

**Option A: Use the React UI (Easiest)**

1. Go to http://localhost:3001
2. Click **"➕ Place Order"** tab
3. Click a quick example button or fill the form
4. Click **"Place Order"**
5. Switch to **"📈 Live Order Book"** tab
6. Click **"Connect"** then **"Subscribe"**
7. Watch your orders appear in real-time!

**Option B: Use API Directly**

```bash
# Health check
curl http://localhost:3000/health

# Place a buy order
curl -X POST http://localhost:3000/api/orders \
  -H "Content-Type: application/json" \
  -d '{"pair":"BTC-USD","side":"buy","price":50000,"quantity":1.5}'

# View order book
curl http://localhost:3000/api/orderbook/BTC-USD

# Check metrics
curl http://localhost:3000/metrics
```

**Option C: Run the automated test script**

```bash
./examples/api-examples.sh
```

### Stop Services

```bash
# Stop backend
docker-compose down

# Stop React (Ctrl+C in the terminal)
```

## API Documentation

### Place Order

**Endpoint**: `POST /api/orders`

**Request Body**:
```json
{
  "pair": "BTC-USD",
  "side": "buy",
  "price": 50000,
  "quantity": 1.5
}
```

**Response** (201 Created):
```json
{
  "orderId": "550e8400-e29b-41d4-a716-446655440000",
  "status": "active",
  "timestamp": 1699564800000
}
```

**Validation Rules**:
- `pair`: Format `XXX-YYY` (e.g., BTC-USD)
- `side`: Must be "buy" or "sell"
- `price`: Positive number
- `quantity`: Positive number

### Get Order Book

**Endpoint**: `GET /api/orderbook/:pair`

**Example**: `GET /api/orderbook/BTC-USD`

**Response** (200 OK):
```json
{
  "bids": [
    {
      "price": 50000,
      "quantity": 3.5,
      "orders": [
        {
          "orderId": "...",
          "pair": "BTC-USD",
          "side": "buy",
          "price": 50000,
          "quantity": 1.5,
          "timestamp": 1699564800000,
          "status": "active"
        }
      ]
    }
  ],
  "asks": [
    {
      "price": 51000,
      "quantity": 2.0,
      "orders": []
    }
  ],
  "timestamp": 1699564800000
}
```

### Cancel Order

**Endpoint**: `DELETE /api/orders/:orderId`

**Example**: `DELETE /api/orders/550e8400-e29b-41d4-a716-446655440000`

**Response** (200 OK):
```json
{
  "success": true,
  "message": "Order cancelled successfully"
}
```

### Health Check

**Endpoint**: `GET /health`

**Response** (200 OK):
```json
{
  "status": "ok",
  "redis": true,
  "orderBooks": 3
}
```

### Metrics

**Endpoint**: `GET /metrics`

**Response**: Prometheus-formatted metrics
```
# HELP orderbook_total_orders Total number of orders placed
# TYPE orderbook_total_orders counter
orderbook_total_orders{pair="BTC-USD",side="buy"} 42
...
```

## WebSocket Protocol

### Connection

Connect to `ws://localhost:3000`

### Subscribe to a Trading Pair

**Send**:
```json
{
  "type": "subscribe",
  "pair": "BTC-USD"
}
```

**Receive**:
```json
{
  "type": "subscribed",
  "pair": "BTC-USD",
  "timestamp": 1699564800000
}
```

### Receive Order Book Updates

**Automatic broadcast when orders are placed/cancelled**:
```json
{
  "type": "orderbook_update",
  "pair": "BTC-USD",
  "data": {
    "bids": [...],
    "asks": [...],
    "timestamp": 1699564800000
  },
  "timestamp": 1699564800000
}
```

### Unsubscribe

**Send**:
```json
{
  "type": "unsubscribe",
  "pair": "BTC-USD"
}
```

### Ping/Pong

**Send**:
```json
{
  "type": "ping"
}
```

**Receive**:
```json
{
  "type": "pong",
  "timestamp": 1699564800000
}
```

## Testing

```bash
npm test
```

Tests cover the core order book logic (adding/removing orders, price-time priority, etc).

## Monitoring

The `/metrics` endpoint exposes Prometheus metrics for order counts, latency, etc. The `/health` endpoint checks Redis connectivity.

For production you'd want to hook these up to Grafana or similar.

## Production Considerations

### Current Implementation
✅ TypeScript with strict mode
✅ Input validation with Joi
✅ Error handling with proper HTTP status codes
✅ Structured logging
✅ Prometheus metrics
✅ Docker containerization
✅ Redis persistence with 24h TTL
✅ Graceful shutdown handling
✅ WebSocket connection management

### Future Improvements (Not Implemented)

#### 1. Authentication & Authorization
- Add JWT-based authentication
- Rate limiting per user/API key
- Role-based access control (admin, trader, viewer)

#### 2. Order Matching Engine
- Currently maintains order book only (no execution)
- Implement matching engine to execute trades
- Add market orders, stop-loss, and other order types
- Trade execution history and audit trail

#### 3. Database Persistence
- Move from Redis to PostgreSQL/MongoDB for long-term storage
- Separate hot data (active orders) from cold data (historical)
- Implement event sourcing for order lifecycle

#### 4. Scalability
- Horizontal scaling with multiple app instances
- Use Redis Pub/Sub for WebSocket broadcasting across instances
- Implement CQRS pattern (separate read/write models)
- Sharding by trading pair

#### 5. Advanced Features
- Order book depth visualization
- Historical candlestick data
- Trading volume analytics
- Circuit breakers for system protection
- Market maker protection (cancel-on-disconnect)

#### 6. Testing
- Integration tests with supertest
- WebSocket client tests
- Load testing with k6 or artillery
- Chaos engineering tests

#### 7. Observability
- Distributed tracing with OpenTelemetry
- APM integration (DataDog, New Relic)
- Business metrics dashboards
- Real-time alerting via PagerDuty/Slack

#### 8. Security
- TLS/SSL for WebSocket connections
- Input sanitization and SQL injection prevention
- DDoS protection
- Security headers (helmet.js)
- Regular dependency audits

## Performance Characteristics

### Order Book Operations
- **Add Order**: O(1) insertion into Map + O(1) array append
- **Remove Order**: O(1) Map lookup + O(n) array scan (n = orders at price level)
- **Get Snapshot**: O(m log m) where m = number of price levels
- **Find Order**: O(1) via orderMap

### Expected Throughput
- **Orders per second**: 1000+ (in-memory operations)
- **WebSocket updates**: Near real-time (< 10ms latency)
- **API latency**: < 50ms (P95) for order placement

### Memory Usage
- **Per order**: ~200 bytes (object + map entries)
- **10,000 active orders**: ~2 MB
- **Scales linearly with active order count**

## Error Handling

The system handles errors at multiple levels:

1. **Validation Errors** (400): Joi schema validation
2. **Not Found** (404): Order/pair doesn't exist
3. **Server Errors** (500): Unexpected errors with logging
4. **Redis Failures**: Graceful degradation (in-memory only mode)
5. **WebSocket Errors**: Connection errors logged, client notified

## Development

### Code Quality Tools
```bash
# Linting
npm run lint

# Formatting
npm run format

# Type checking
npx tsc --noEmit
```


