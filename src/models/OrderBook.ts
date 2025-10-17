import { Order } from './Order';

export interface PriceLevel {
  price: number;
  quantity: number;
  orders: Order[];
}

export interface OrderBookSnapshot {
  bids: PriceLevel[];
  asks: PriceLevel[];
  timestamp: number;
}

export interface OrderBookUpdate {
  type: 'orderbook_update';
  pair: string;
  data: OrderBookSnapshot;
  timestamp: number;
}

/**
 * In-memory data structure for maintaining the order book
 * Uses Map for O(1) price level lookups
 */
export class OrderBookData {
  // Map<price, Order[]> - sorted by price
  public bids: Map<number, Order[]> = new Map();
  public asks: Map<number, Order[]> = new Map();

  // Map<orderId, Order> - for quick order lookups
  public orderMap: Map<string, Order> = new Map();

  constructor(public pair: string) {}

  addOrder(order: Order): void {
    const side = order.side === 'buy' ? this.bids : this.asks;

    if (!side.has(order.price)) {
      side.set(order.price, []);
    }

    const orders = side.get(order.price)!;
    orders.push(order);
    this.orderMap.set(order.orderId, order);
  }

  removeOrder(orderId: string): Order | null {
    const order = this.orderMap.get(orderId);
    if (!order) {
      return null;
    }

    const side = order.side === 'buy' ? this.bids : this.asks;
    const orders = side.get(order.price);

    if (orders) {
      const index = orders.findIndex((o) => o.orderId === orderId);
      if (index !== -1) {
        orders.splice(index, 1);

        // Remove price level if no orders left
        if (orders.length === 0) {
          side.delete(order.price);
        }
      }
    }

    this.orderMap.delete(orderId);
    return order;
  }

  /**
   * Get order by ID
   */
  getOrder(orderId: string): Order | undefined {
    return this.orderMap.get(orderId);
  }

  /**
   * Get sorted price levels for bids (descending) and asks (ascending)
   */
  getSnapshot(): OrderBookSnapshot {
    const bids = this.getPriceLevels(this.bids, true);
    const asks = this.getPriceLevels(this.asks, false);

    return {
      bids,
      asks,
      timestamp: Date.now(),
    };
  }

  /**
   * Convert Map to sorted PriceLevel array
   * @param side - bids or asks Map
   * @param descending - true for bids (best price = highest), false for asks (best price = lowest)
   */
  private getPriceLevels(side: Map<number, Order[]>, descending: boolean): PriceLevel[] {
    const levels: PriceLevel[] = [];

    for (const [price, orders] of side.entries()) {
      const quantity = orders.reduce((sum, order) => sum + order.quantity, 0);

      // Sort orders by timestamp (earliest first) to maintain time priority
      const sortedOrders = [...orders].sort((a, b) => a.timestamp - b.timestamp);

      levels.push({
        price,
        quantity,
        orders: sortedOrders,
      });
    }

    // Sort by price: bids descending (best price first), asks ascending
    levels.sort((a, b) => descending ? b.price - a.price : a.price - b.price);

    return levels;
  }

  /**
   * Get total number of active orders
   */
  getOrderCount(): number {
    return this.orderMap.size;
  }
}
