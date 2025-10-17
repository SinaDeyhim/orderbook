# Order Book Management System - React Client

A modern React-based frontend for the Order Book Management System.

## Features

- **📈 Live Order Book** - Real-time WebSocket updates
- **➕ Place Orders** - Submit buy/sell orders with instant feedback
- **🎨 Modern UI** - Dark theme with smooth animations
- **📱 Responsive** - Works on desktop and mobile

## Quick Start

### 1. Install Dependencies

```bash
cd client
npm install
```

### 2. Start the Backend

Make sure the backend is running first:

```bash
# In the root directory
docker-compose up
```

### 3. Start the React App

```bash
# In the client directory
npm start
```

The app will open at **http://localhost:3001**

## Usage

### Place Order Tab

1. Select a trading pair (BTC-USD, ETH-USD, etc.)
2. Choose Buy or Sell
3. Enter price and quantity
4. Click "Place Order"
5. See instant confirmation with order ID

**Quick Examples:**
- Pre-filled buttons let you test with one click
- Try different pairs and see them in the order book

### Live Order Book Tab

1. Click "Connect" to establish WebSocket connection
2. Select a trading pair
3. Click "Subscribe" to receive updates
4. Watch real-time changes as orders are placed/cancelled
5. Activity log shows all events

## How It Works

### API Communication

The React app communicates with the backend in two ways:

**REST API (for placing orders):**
```javascript
fetch('/api/orders', {
  method: 'POST',
  body: JSON.stringify({ pair, side, price, quantity })
})
```

**WebSocket (for real-time updates):**
```javascript
const ws = new WebSocket('ws://localhost:3000');
ws.send(JSON.stringify({ type: 'subscribe', pair: 'BTC-USD' }));
```

### Proxy Configuration

The `package.json` includes:
```json
"proxy": "http://localhost:3000"
```

This proxies API requests to the backend server, avoiding CORS issues.

## Project Structure

```
client/
├── public/
│   └── index.html          # HTML template
├── src/
│   ├── components/
│   │   ├── OrderForm.js    # Order submission form
│   │   ├── OrderForm.css
│   │   ├── OrderBook.js    # Live order book with WebSocket
│   │   └── OrderBook.css
│   ├── App.js              # Main app with tabs
│   ├── App.css
│   ├── index.js            # React entry point
│   └── index.css
├── package.json
└── README.md
```

## Components

### OrderForm Component
- Form for submitting buy/sell orders
- Real-time validation
- Success/error messages
- Quick example buttons
- Responsive design

### OrderBook Component
- WebSocket connection management
- Real-time order book display
- Subscribe to multiple trading pairs
- Activity log with timestamps
- Color-coded bids (green) and asks (red)

### App Component
- Tab navigation
- Header with branding
- Footer with links
- Manages active view state

## Customization

### Change Colors

Edit the CSS files:
- `App.css` - Overall theme
- `OrderForm.css` - Form styling
- `OrderBook.css` - Order book styling

### Add New Trading Pairs

Add to the select options in both components:
```javascript
<option value="NEW-PAIR">NEW-PAIR</option>
```

### Change WebSocket URL

Update in `OrderBook.js`:
```javascript
const ws = new WebSocket('ws://your-server:port');
```

## Troubleshooting

**"Proxy error"**
- Backend isn't running
- Start with `docker-compose up` in root directory

**"WebSocket connection failed"**
- Check backend is running on port 3000
- Verify no firewall blocking WebSocket connections

**"Module not found"**
- Run `npm install` again
- Delete `node_modules` and reinstall

**Port 3001 in use**
- React uses 3001 by default (3000 is for backend)
- Change with `PORT=3002 npm start`

## Building for Production

```bash
npm run build
```

Creates optimized production build in `build/` directory.

To serve:
```bash
npx serve -s build
```

## Testing

```bash
npm test
```

Runs the test runner in interactive watch mode.

## Technologies Used

- **React 18** - UI library
- **WebSocket API** - Real-time communication
- **Fetch API** - REST API calls
- **CSS3** - Styling with dark theme
- **React Hooks** - useState, useEffect, useRef

---

Built with ❤️ for demonstrating production-quality full-stack development.
