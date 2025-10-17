#!/bin/bash

# Order Book Management System - API Examples
# Make sure the server is running at http://localhost:3000

BASE_URL="http://localhost:3000"

echo "=== Order Book Management System - API Examples ==="
echo ""

# Health check
echo "1. Health Check"
curl -s "${BASE_URL}/health" | jq '.'
echo ""

# Place buy orders for BTC-USD
echo "2. Place Buy Orders (BTC-USD)"
curl -s -X POST "${BASE_URL}/api/orders" \
  -H "Content-Type: application/json" \
  -d '{
    "pair": "BTC-USD",
    "side": "buy",
    "price": 95000,
    "quantity": 1.5
  }' | jq '.'

BUY_ORDER=$(curl -s -X POST "${BASE_URL}/api/orders" \
  -H "Content-Type: application/json" \
  -d '{
    "pair": "BTC-USD",
    "side": "buy",
    "price": 94500,
    "quantity": 2.0
  }')
echo "$BUY_ORDER" | jq '.'
BUY_ORDER_ID=$(echo "$BUY_ORDER" | jq -r '.orderId')

curl -s -X POST "${BASE_URL}/api/orders" \
  -H "Content-Type: application/json" \
  -d '{
    "pair": "BTC-USD",
    "side": "buy",
    "price": 94000,
    "quantity": 0.5
  }' | jq '.'
echo ""

# Place sell orders for BTC-USD
echo "3. Place Sell Orders (BTC-USD)"
curl -s -X POST "${BASE_URL}/api/orders" \
  -H "Content-Type: application/json" \
  -d '{
    "pair": "BTC-USD",
    "side": "sell",
    "price": 96000,
    "quantity": 1.0
  }' | jq '.'

curl -s -X POST "${BASE_URL}/api/orders" \
  -H "Content-Type: application/json" \
  -d '{
    "pair": "BTC-USD",
    "side": "sell",
    "price": 96500,
    "quantity": 1.2
  }' | jq '.'
echo ""

# Get order book
echo "4. Get Order Book for BTC-USD"
curl -s "${BASE_URL}/api/orderbook/BTC-USD" | jq '.'
echo ""

# Place orders for ETH-USD
echo "5. Place Orders for ETH-USD"
curl -s -X POST "${BASE_URL}/api/orders" \
  -H "Content-Type: application/json" \
  -d '{
    "pair": "ETH-USD",
    "side": "buy",
    "price": 3500,
    "quantity": 5.0
  }' | jq '.'

curl -s -X POST "${BASE_URL}/api/orders" \
  -H "Content-Type: application/json" \
  -d '{
    "pair": "ETH-USD",
    "side": "sell",
    "price": 3600,
    "quantity": 3.0
  }' | jq '.'
echo ""

# Get ETH-USD order book
echo "6. Get Order Book for ETH-USD"
curl -s "${BASE_URL}/api/orderbook/ETH-USD" | jq '.'
echo ""

# Place orders for SOL-USD
echo "7. Place Orders for SOL-USD"
curl -s -X POST "${BASE_URL}/api/orders" \
  -H "Content-Type: application/json" \
  -d '{
    "pair": "SOL-USD",
    "side": "buy",
    "price": 180,
    "quantity": 10.0
  }' | jq '.'

curl -s -X POST "${BASE_URL}/api/orders" \
  -H "Content-Type: application/json" \
  -d '{
    "pair": "SOL-USD",
    "side": "sell",
    "price": 185,
    "quantity": 8.0
  }' | jq '.'
echo ""

# Get SOL-USD order book
echo "8. Get Order Book for SOL-USD"
curl -s "${BASE_URL}/api/orderbook/SOL-USD" | jq '.'
echo ""

# Place orders for DOGE-USD
echo "9. Place Orders for DOGE-USD"
curl -s -X POST "${BASE_URL}/api/orders" \
  -H "Content-Type: application/json" \
  -d '{
    "pair": "DOGE-USD",
    "side": "buy",
    "price": 0.35,
    "quantity": 1000.0
  }' | jq '.'

curl -s -X POST "${BASE_URL}/api/orders" \
  -H "Content-Type: application/json" \
  -d '{
    "pair": "DOGE-USD",
    "side": "sell",
    "price": 0.36,
    "quantity": 1500.0
  }' | jq '.'
echo ""

# Get DOGE-USD order book
echo "10. Get Order Book for DOGE-USD"
curl -s "${BASE_URL}/api/orderbook/DOGE-USD" | jq '.'
echo ""

# Cancel an order
echo "11. Cancel Order (${BUY_ORDER_ID})"
curl -s -X DELETE "${BASE_URL}/api/orders/${BUY_ORDER_ID}" | jq '.'
echo ""

# Get updated BTC-USD order book
echo "12. Get Updated Order Book for BTC-USD (after cancellation)"
curl -s "${BASE_URL}/api/orderbook/BTC-USD" | jq '.'
echo ""

# Get metrics
echo "13. Get Metrics (Prometheus format - first 40 lines)"
curl -s "${BASE_URL}/metrics" | head -40
echo ""

echo "=== Examples Complete ==="
echo ""
echo "Summary:"
echo "- Created orders for: BTC-USD, ETH-USD, SOL-USD, DOGE-USD"
echo "- All trading pairs now have active order books"
echo "- Try viewing them in the React app at http://localhost:3001"
