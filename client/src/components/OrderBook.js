import React, { useState, useEffect, useRef } from 'react';
import './OrderBook.css';

function OrderBook() {
  const [connected, setConnected] = useState(false);
  const [selectedPair, setSelectedPair] = useState('BTC-USD');
  const [orderBookData, setOrderBookData] = useState({ bids: [], asks: [] });
  const [logs, setLogs] = useState([]);
  const wsRef = useRef(null);

  const addLog = (message, type = 'info') => {
    const timestamp = new Date().toLocaleTimeString();
    setLogs((prev) => [{ timestamp, message, type }, ...prev.slice(0, 49)]);
  };

  const connect = () => {
    if (wsRef.current) {
      addLog('Already connected', 'warning');
      return;
    }

    const wsUrl = process.env.REACT_APP_WS_URL || 'ws://localhost:3000';
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      setConnected(true);
      addLog('Connected to WebSocket', 'success');
    };

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      handleMessage(data);
    };

    ws.onerror = () => {
      addLog('WebSocket error', 'error');
    };

    ws.onclose = () => {
      setConnected(false);
      wsRef.current = null;
      addLog('Connection closed', 'warning');
    };
  };

  const disconnect = () => {
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
      setConnected(false);
      addLog('Disconnected', 'info');
    }
  };

  const subscribe = (pair) => {
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
      addLog('Not connected', 'error');
      return;
    }

    wsRef.current.send(JSON.stringify({ type: 'subscribe', pair }));
    addLog(`Subscribing to ${pair}`, 'info');
  };

  const handleMessage = (data) => {
    switch (data.type) {
      case 'connected':
        addLog(data.message, 'success');
        break;

      case 'subscribed':
        addLog(`Subscribed to ${data.pair}`, 'success');
        // Fetch initial order book
        fetchOrderBook(data.pair);
        break;

      case 'unsubscribed':
        addLog(`Unsubscribed from ${data.pair}`, 'info');
        break;

      case 'orderbook_update':
        addLog(`Order book updated: ${data.pair}`, 'update');
        setOrderBookData(data.data);
        break;

      default:
        addLog(`Unknown message: ${data.type}`, 'warning');
    }
  };

  const fetchOrderBook = async (pair) => {
    try {
      const response = await fetch(`/api/orderbook/${pair}`);
      if (response.ok) {
        const data = await response.json();
        setOrderBookData(data);
      }
    } catch (error) {
      addLog('Failed to fetch order book', 'error');
    }
  };

  const handlePairChange = (pair) => {
    setSelectedPair(pair);
    if (connected) {
      subscribe(pair);
    }
  };

  useEffect(() => {
    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, []);

  return (
    <div className="orderbook-container">
      <div className="controls">
        <div className="control-group">
          <label>Trading Pair:</label>
          <select value={selectedPair} onChange={(e) => handlePairChange(e.target.value)}>
            <option value="BTC-USD">BTC-USD</option>
            <option value="ETH-USD">ETH-USD</option>
            <option value="SOL-USD">SOL-USD</option>
            <option value="DOGE-USD">DOGE-USD</option>
          </select>
        </div>

        <div className="control-buttons">
          <button onClick={connect} disabled={connected} className="connect-btn">
            Connect
          </button>
          <button onClick={disconnect} disabled={!connected} className="disconnect-btn">
            Disconnect
          </button>
          <button
            onClick={() => subscribe(selectedPair)}
            disabled={!connected}
            className="subscribe-btn"
          >
            Subscribe
          </button>
        </div>

        <div className={`status ${connected ? 'connected' : 'disconnected'}`}>
          {connected ? '● Connected' : '○ Disconnected'}
        </div>
      </div>

      <div className="orderbook-grid">
        <div className="orderbook-side bids">
          <h3>Bids (Buy Orders)</h3>
          <table>
            <thead>
              <tr>
                <th>Price</th>
                <th>Quantity</th>
                <th>Orders</th>
              </tr>
            </thead>
            <tbody>
              {orderBookData.bids.length === 0 ? (
                <tr>
                  <td colSpan="3" className="empty">
                    No bids
                  </td>
                </tr>
              ) : (
                orderBookData.bids.map((level, idx) => (
                  <tr key={idx}>
                    <td className="price">${level.price.toLocaleString()}</td>
                    <td>{level.quantity.toFixed(4)}</td>
                    <td>{level.orders.length}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="orderbook-side asks">
          <h3>Asks (Sell Orders)</h3>
          <table>
            <thead>
              <tr>
                <th>Price</th>
                <th>Quantity</th>
                <th>Orders</th>
              </tr>
            </thead>
            <tbody>
              {orderBookData.asks.length === 0 ? (
                <tr>
                  <td colSpan="3" className="empty">
                    No asks
                  </td>
                </tr>
              ) : (
                orderBookData.asks.map((level, idx) => (
                  <tr key={idx}>
                    <td className="price">${level.price.toLocaleString()}</td>
                    <td>{level.quantity.toFixed(4)}</td>
                    <td>{level.orders.length}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="activity-log">
        <h3>Activity Log</h3>
        <div className="log-entries">
          {logs.map((log, idx) => (
            <div key={idx} className={`log-entry ${log.type}`}>
              <span className="timestamp">[{log.timestamp}]</span> {log.message}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default OrderBook;
