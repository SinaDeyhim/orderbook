# Quick Start Guide

Get the Order Book Management System up and running in 5 minutes.

## Option 1: Docker (Recommended)

The fastest way to get started:

```bash
# 1. Build and start services
docker-compose up --build

# 2. In another terminal, test the API
curl http://localhost:3000/health

# 3. Open the WebSocket client
# Open examples/websocket-client.html in your browser
```

## Option 2: Local Development

If you prefer to run without Docker:

```bash
# 1. Install dependencies
npm install

# 2. Start Redis (required)
# macOS:
brew install redis && brew services start redis

# Linux:
sudo apt-get install redis-server && sudo systemctl start redis

# 3. Start the server
npm run dev

# Server starts at http://localhost:3000
```

## Quick API Test

```bash
# Place a buy order
curl -X POST http://localhost:3000/api/orders \
  -H "Content-Type: application/json" \
  -d '{
    "pair": "BTC-USD",
    "side": "buy",
    "price": 50000,
    "quantity": 1.5
  }'

# Place a sell order
curl -X POST http://localhost:3000/api/orders \
  -H "Content-Type: application/json" \
  -d '{
    "pair": "BTC-USD",
    "side": "sell",
    "price": 51000,
    "quantity": 1.0
  }'

# Get order book
curl http://localhost:3000/api/orderbook/BTC-USD | jq '.'
```

## Quick WebSocket Test

```bash
# Install wscat if you don't have it
npm install -g wscat

# Connect to WebSocket
wscat -c ws://localhost:3000

# Subscribe to BTC-USD
> {"type":"subscribe","pair":"BTC-USD"}

# You'll receive real-time updates as orders are placed/cancelled
```

## Run Tests

```bash
npm test
```

## Check Metrics

```bash
# View Prometheus metrics
curl http://localhost:3000/metrics
```

## What's Next?

- Read the full [README.md](README.md) for detailed documentation
- Try the interactive WebSocket client: `examples/websocket-client.html`
- Run the API examples: `./examples/api-examples.sh`
- Explore the code structure in `src/`

## Troubleshooting

### Redis Connection Error
If you see "Redis Client Error", make sure Redis is running:
```bash
# Check Redis status
redis-cli ping  # Should respond with "PONG"
```

### Port Already in Use
If port 3000 is busy, change it in `.env`:
```bash
PORT=3001
```

### Docker Build Issues
```bash
# Clean rebuild
docker-compose down
docker-compose up --build --force-recreate
```

## Architecture Overview

```
REST API ──► OrderBookService ──► In-Memory Order Book
                 │                        │
                 ▼                        ▼
              Redis                  WebSocket
            (Backup)               (Real-time)
```

Key features working out of the box:
- ✅ Price-time priority order matching
- ✅ Real-time WebSocket updates
- ✅ Redis persistence (24h TTL)
- ✅ Prometheus metrics at /metrics
- ✅ Health check at /health
- ✅ Full input validation
- ✅ Structured logging

Happy coding!
