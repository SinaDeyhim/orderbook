import React, { useState } from 'react';
import './OrderForm.css';

function OrderForm() {
  const [formData, setFormData] = useState({
    pair: 'BTC-USD',
    side: 'buy',
    price: '',
    quantity: '',
  });
  const [status, setStatus] = useState({ type: '', message: '' });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setStatus({ type: '', message: '' });

    try {
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          pair: formData.pair,
          side: formData.side,
          price: parseFloat(formData.price),
          quantity: parseFloat(formData.quantity),
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setStatus({
          type: 'success',
          message: `Order placed successfully! ID: ${data.orderId}`,
        });
        // Reset form
        setFormData({ ...formData, price: '', quantity: '' });
      } else {
        setStatus({
          type: 'error',
          message: data.details ? data.details.join(', ') : data.message || 'Failed to place order',
        });
      }
    } catch (error) {
      setStatus({
        type: 'error',
        message: 'Network error. Make sure the server is running.',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  return (
    <div className="order-form-container">
      <h2>Place Order</h2>

      <form onSubmit={handleSubmit} className="order-form">
        <div className="form-group">
          <label htmlFor="pair">Trading Pair</label>
          <select
            id="pair"
            name="pair"
            value={formData.pair}
            onChange={handleChange}
            required
          >
            <option value="BTC-USD">BTC-USD</option>
            <option value="ETH-USD">ETH-USD</option>
            <option value="SOL-USD">SOL-USD</option>
            <option value="DOGE-USD">DOGE-USD</option>
          </select>
        </div>

        <div className="form-group">
          <label htmlFor="side">Side</label>
          <div className="side-toggle">
            <button
              type="button"
              className={`side-btn ${formData.side === 'buy' ? 'active buy' : ''}`}
              onClick={() => setFormData({ ...formData, side: 'buy' })}
            >
              Buy
            </button>
            <button
              type="button"
              className={`side-btn ${formData.side === 'sell' ? 'active sell' : ''}`}
              onClick={() => setFormData({ ...formData, side: 'sell' })}
            >
              Sell
            </button>
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="price">Price (USD)</label>
          <input
            type="number"
            id="price"
            name="price"
            value={formData.price}
            onChange={handleChange}
            placeholder="50000.00"
            step="0.01"
            min="0.01"
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="quantity">Quantity</label>
          <input
            type="number"
            id="quantity"
            name="quantity"
            value={formData.quantity}
            onChange={handleChange}
            placeholder="1.5"
            step="0.0001"
            min="0.0001"
            required
          />
        </div>

        {status.message && (
          <div className={`status-message ${status.type}`}>
            {status.message}
          </div>
        )}

        <button type="submit" className="submit-btn" disabled={loading}>
          {loading ? 'Placing Order...' : 'Place Order'}
        </button>
      </form>

      <div className="order-info">
        <h3>Quick Examples</h3>
        <div className="examples">
          <button
            onClick={() =>
              setFormData({ pair: 'BTC-USD', side: 'buy', price: '50000', quantity: '1.5' })
            }
            className="example-btn"
          >
            Buy 1.5 BTC @ $50,000
          </button>
          <button
            onClick={() =>
              setFormData({ pair: 'BTC-USD', side: 'sell', price: '51000', quantity: '1.0' })
            }
            className="example-btn"
          >
            Sell 1.0 BTC @ $51,000
          </button>
          <button
            onClick={() =>
              setFormData({ pair: 'ETH-USD', side: 'buy', price: '3000', quantity: '5.0' })
            }
            className="example-btn"
          >
            Buy 5.0 ETH @ $3,000
          </button>
        </div>
      </div>
    </div>
  );
}

export default OrderForm;
