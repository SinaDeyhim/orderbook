import React, { useState } from 'react';
import OrderForm from './components/OrderForm';
import OrderBook from './components/OrderBook';
import './App.css';

function App() {
  const [activeTab, setActiveTab] = useState('orderbook');

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-content">
          <h1>📊 Order Book Management System</h1>
          <p className="subtitle">Real-time Crypto Exchange Order Book</p>
        </div>
      </header>

      <nav className="tabs">
        <button
          className={`tab ${activeTab === 'orderbook' ? 'active' : ''}`}
          onClick={() => setActiveTab('orderbook')}
        >
          📈 Live Order Book
        </button>
        <button
          className={`tab ${activeTab === 'place-order' ? 'active' : ''}`}
          onClick={() => setActiveTab('place-order')}
        >
          ➕ Place Order
        </button>
      </nav>

      <main className="app-content">
        {activeTab === 'orderbook' ? <OrderBook /> : <OrderForm />}
      </main>

      <footer className="app-footer">
        <p>
          <a href="http://localhost:3000/health" target="_blank" rel="noopener noreferrer">
            Health
          </a>{' '}
          |{' '}
          <a href="http://localhost:3000/metrics" target="_blank" rel="noopener noreferrer">
            Metrics
          </a>
        </p>
      </footer>
    </div>
  );
}

export default App;
