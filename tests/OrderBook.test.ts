import { OrderBookData, Order } from '../src/models';

describe('OrderBookData', () => {
  let orderBook: OrderBookData;

  beforeEach(() => {
    orderBook = new OrderBookData('BTC-USD');
  });

  describe('addOrder', () => {
    it('should add a buy order to bids', () => {
      const order: Order = {
        orderId: '1',
        pair: 'BTC-USD',
        side: 'buy',
        price: 50000,
        quantity: 1.5,
        timestamp: Date.now(),
        status: 'active',
      };

      orderBook.addOrder(order);

      expect(orderBook.bids.has(50000)).toBe(true);
      expect(orderBook.bids.get(50000)).toHaveLength(1);
      expect(orderBook.orderMap.get('1')).toEqual(order);
    });

    it('should add a sell order to asks', () => {
      const order: Order = {
        orderId: '2',
        pair: 'BTC-USD',
        side: 'sell',
        price: 51000,
        quantity: 2.0,
        timestamp: Date.now(),
        status: 'active',
      };

      orderBook.addOrder(order);

      expect(orderBook.asks.has(51000)).toBe(true);
      expect(orderBook.asks.get(51000)).toHaveLength(1);
      expect(orderBook.orderMap.get('2')).toEqual(order);
    });

    it('should add multiple orders at the same price level', () => {
      const order1: Order = {
        orderId: '1',
        pair: 'BTC-USD',
        side: 'buy',
        price: 50000,
        quantity: 1.0,
        timestamp: Date.now(),
        status: 'active',
      };

      const order2: Order = {
        orderId: '2',
        pair: 'BTC-USD',
        side: 'buy',
        price: 50000,
        quantity: 2.0,
        timestamp: Date.now() + 1000,
        status: 'active',
      };

      orderBook.addOrder(order1);
      orderBook.addOrder(order2);

      expect(orderBook.bids.get(50000)).toHaveLength(2);
      expect(orderBook.getOrderCount()).toBe(2);
    });
  });

  describe('removeOrder', () => {
    it('should remove an order from the book', () => {
      const order: Order = {
        orderId: '1',
        pair: 'BTC-USD',
        side: 'buy',
        price: 50000,
        quantity: 1.0,
        timestamp: Date.now(),
        status: 'active',
      };

      orderBook.addOrder(order);
      const removed = orderBook.removeOrder('1');

      expect(removed).toEqual(order);
      expect(orderBook.orderMap.has('1')).toBe(false);
      expect(orderBook.bids.has(50000)).toBe(false);
    });

    it('should return null when removing non-existent order', () => {
      const removed = orderBook.removeOrder('non-existent');
      expect(removed).toBeNull();
    });

    it('should keep price level if other orders exist', () => {
      const order1: Order = {
        orderId: '1',
        pair: 'BTC-USD',
        side: 'buy',
        price: 50000,
        quantity: 1.0,
        timestamp: Date.now(),
        status: 'active',
      };

      const order2: Order = {
        orderId: '2',
        pair: 'BTC-USD',
        side: 'buy',
        price: 50000,
        quantity: 2.0,
        timestamp: Date.now() + 1000,
        status: 'active',
      };

      orderBook.addOrder(order1);
      orderBook.addOrder(order2);
      orderBook.removeOrder('1');

      expect(orderBook.bids.has(50000)).toBe(true);
      expect(orderBook.bids.get(50000)).toHaveLength(1);
      expect(orderBook.getOrderCount()).toBe(1);
    });
  });

  describe('getSnapshot', () => {
    it('should return empty snapshot for empty order book', () => {
      const snapshot = orderBook.getSnapshot();

      expect(snapshot.bids).toHaveLength(0);
      expect(snapshot.asks).toHaveLength(0);
      expect(snapshot.timestamp).toBeDefined();
    });

    it('should sort bids in descending order (best price first)', () => {
      const orders: Order[] = [
        {
          orderId: '1',
          pair: 'BTC-USD',
          side: 'buy',
          price: 50000,
          quantity: 1.0,
          timestamp: Date.now(),
          status: 'active',
        },
        {
          orderId: '2',
          pair: 'BTC-USD',
          side: 'buy',
          price: 51000,
          quantity: 1.5,
          timestamp: Date.now(),
          status: 'active',
        },
        {
          orderId: '3',
          pair: 'BTC-USD',
          side: 'buy',
          price: 49000,
          quantity: 2.0,
          timestamp: Date.now(),
          status: 'active',
        },
      ];

      orders.forEach((order) => orderBook.addOrder(order));
      const snapshot = orderBook.getSnapshot();

      expect(snapshot.bids).toHaveLength(3);
      expect(snapshot.bids[0].price).toBe(51000); // Highest price first
      expect(snapshot.bids[1].price).toBe(50000);
      expect(snapshot.bids[2].price).toBe(49000);
    });

    it('should sort asks in ascending order (best price first)', () => {
      const orders: Order[] = [
        {
          orderId: '1',
          pair: 'BTC-USD',
          side: 'sell',
          price: 52000,
          quantity: 1.0,
          timestamp: Date.now(),
          status: 'active',
        },
        {
          orderId: '2',
          pair: 'BTC-USD',
          side: 'sell',
          price: 51000,
          quantity: 1.5,
          timestamp: Date.now(),
          status: 'active',
        },
        {
          orderId: '3',
          pair: 'BTC-USD',
          side: 'sell',
          price: 53000,
          quantity: 2.0,
          timestamp: Date.now(),
          status: 'active',
        },
      ];

      orders.forEach((order) => orderBook.addOrder(order));
      const snapshot = orderBook.getSnapshot();

      expect(snapshot.asks).toHaveLength(3);
      expect(snapshot.asks[0].price).toBe(51000); // Lowest price first
      expect(snapshot.asks[1].price).toBe(52000);
      expect(snapshot.asks[2].price).toBe(53000);
    });

    it('should aggregate quantities at each price level', () => {
      const orders: Order[] = [
        {
          orderId: '1',
          pair: 'BTC-USD',
          side: 'buy',
          price: 50000,
          quantity: 1.0,
          timestamp: Date.now(),
          status: 'active',
        },
        {
          orderId: '2',
          pair: 'BTC-USD',
          side: 'buy',
          price: 50000,
          quantity: 2.5,
          timestamp: Date.now() + 1000,
          status: 'active',
        },
        {
          orderId: '3',
          pair: 'BTC-USD',
          side: 'buy',
          price: 50000,
          quantity: 1.5,
          timestamp: Date.now() + 2000,
          status: 'active',
        },
      ];

      orders.forEach((order) => orderBook.addOrder(order));
      const snapshot = orderBook.getSnapshot();

      expect(snapshot.bids[0].price).toBe(50000);
      expect(snapshot.bids[0].quantity).toBe(5.0); // 1.0 + 2.5 + 1.5
      expect(snapshot.bids[0].orders).toHaveLength(3);
    });

    it('should maintain price-time priority within price level', () => {
      const timestamp1 = Date.now();
      const timestamp2 = timestamp1 + 1000;
      const timestamp3 = timestamp1 + 2000;

      const orders: Order[] = [
        {
          orderId: '1',
          pair: 'BTC-USD',
          side: 'buy',
          price: 50000,
          quantity: 1.0,
          timestamp: timestamp1,
          status: 'active',
        },
        {
          orderId: '2',
          pair: 'BTC-USD',
          side: 'buy',
          price: 50000,
          quantity: 2.0,
          timestamp: timestamp3,
          status: 'active',
        },
        {
          orderId: '3',
          pair: 'BTC-USD',
          side: 'buy',
          price: 50000,
          quantity: 1.5,
          timestamp: timestamp2,
          status: 'active',
        },
      ];

      orders.forEach((order) => orderBook.addOrder(order));
      const snapshot = orderBook.getSnapshot();

      const priceLevel = snapshot.bids[0];
      expect(priceLevel.orders[0].orderId).toBe('1'); // Earliest
      expect(priceLevel.orders[1].orderId).toBe('3');
      expect(priceLevel.orders[2].orderId).toBe('2'); // Latest
    });
  });

  describe('getOrder', () => {
    it('should retrieve an order by ID', () => {
      const order: Order = {
        orderId: '1',
        pair: 'BTC-USD',
        side: 'buy',
        price: 50000,
        quantity: 1.0,
        timestamp: Date.now(),
        status: 'active',
      };

      orderBook.addOrder(order);
      const retrieved = orderBook.getOrder('1');

      expect(retrieved).toEqual(order);
    });

    it('should return undefined for non-existent order', () => {
      const retrieved = orderBook.getOrder('non-existent');
      expect(retrieved).toBeUndefined();
    });
  });

  describe('getOrderCount', () => {
    it('should return 0 for empty order book', () => {
      expect(orderBook.getOrderCount()).toBe(0);
    });

    it('should return correct count after adding orders', () => {
      const orders: Order[] = [
        {
          orderId: '1',
          pair: 'BTC-USD',
          side: 'buy',
          price: 50000,
          quantity: 1.0,
          timestamp: Date.now(),
          status: 'active',
        },
        {
          orderId: '2',
          pair: 'BTC-USD',
          side: 'sell',
          price: 51000,
          quantity: 2.0,
          timestamp: Date.now(),
          status: 'active',
        },
        {
          orderId: '3',
          pair: 'BTC-USD',
          side: 'buy',
          price: 49000,
          quantity: 1.5,
          timestamp: Date.now(),
          status: 'active',
        },
      ];

      orders.forEach((order) => orderBook.addOrder(order));
      expect(orderBook.getOrderCount()).toBe(3);
    });

    it('should update count after removing orders', () => {
      const order: Order = {
        orderId: '1',
        pair: 'BTC-USD',
        side: 'buy',
        price: 50000,
        quantity: 1.0,
        timestamp: Date.now(),
        status: 'active',
      };

      orderBook.addOrder(order);
      expect(orderBook.getOrderCount()).toBe(1);

      orderBook.removeOrder('1');
      expect(orderBook.getOrderCount()).toBe(0);
    });
  });
});
