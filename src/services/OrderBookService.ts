import { createClient, RedisClientType } from 'redis';
import { v4 as uuidv4 } from 'uuid';
import {
  Order,
  OrderBookData,
  OrderBookSnapshot,
  CreateOrderRequest,
  CreateOrderResponse,
  CancelOrderResponse,
} from '../models';
import { logger, totalOrders, activeOrders, cancelledOrders, ordersPerSecond } from '../utils';

export class OrderBookService {
  private orderBooks: Map<string, OrderBookData> = new Map();
  private redisClient: RedisClientType;
  private isRedisConnected: boolean = false;

  constructor() {
    // Initialize Redis client
    this.redisClient = createClient({
      socket: {
        host: process.env.REDIS_HOST || 'localhost',
        port: parseInt(process.env.REDIS_PORT || '6379'),
      },
      password: process.env.REDIS_PASSWORD || undefined,
    });

    this.setupRedis();
  }

  private async setupRedis(): Promise<void> {
    this.redisClient.on('error', (err) => {
      logger.error('Redis Client Error', { error: err.message });
      this.isRedisConnected = false;
    });

    this.redisClient.on('connect', () => {
      logger.info('Redis client connected');
      this.isRedisConnected = true;
    });

    try {
      await this.redisClient.connect();
    } catch (error) {
      logger.error('Failed to connect to Redis', { error });
      // Continue without Redis - in-memory only mode
    }
  }

  // Get or create an order book for a trading pair
  private getOrCreateOrderBook(pair: string): OrderBookData {
    if (!this.orderBooks.has(pair)) {
      this.orderBooks.set(pair, new OrderBookData(pair));
      logger.info('Created new order book', { pair });
    }
    return this.orderBooks.get(pair)!;
  }

  async placeOrder(request: CreateOrderRequest): Promise<CreateOrderResponse> {
    const orderId = uuidv4();
    const timestamp = Date.now();

    const order: Order = {
      orderId,
      pair: request.pair,
      side: request.side,
      price: request.price,
      quantity: request.quantity,
      timestamp,
      status: 'active',
    };

    const orderBook = this.getOrCreateOrderBook(request.pair);
    orderBook.addOrder(order);

    // TODO: might want to batch these Redis writes for better performance
    await this.persistOrder(order);

    // metrics
    totalOrders.labels(request.pair, request.side).inc();
    ordersPerSecond.labels(request.pair).inc();
    activeOrders.labels(request.pair).set(orderBook.getOrderCount());

    logger.info('Order placed', {
      orderId,
      pair: request.pair,
      side: request.side,
      price: request.price,
      quantity: request.quantity,
    });

    return {
      orderId,
      status: 'active',
      timestamp,
    };
  }

  /**
   * Cancel an existing order
   */
  async cancelOrder(orderId: string): Promise<CancelOrderResponse> {
    // Find the order across all order books
    let order: Order | null = null;
    let orderBook: OrderBookData | undefined;

    for (const book of this.orderBooks.values()) {
      const foundOrder = book.getOrder(orderId);
      if (foundOrder) {
        order = foundOrder;
        orderBook = book;
        break;
      }
    }

    if (!order || !orderBook) {
      logger.warn('Order not found for cancellation', { orderId });
      return {
        success: false,
        message: 'Order not found',
      };
    }

    // Check if order is already cancelled
    if (order.status === 'cancelled') {
      return {
        success: false,
        message: 'Order is already cancelled',
      };
    }

    // Remove from order book
    orderBook.removeOrder(orderId);

    // Update order status in Redis
    order.status = 'cancelled';
    await this.persistOrder(order);

    // Update metrics
    cancelledOrders.labels(order.pair).inc();
    activeOrders.labels(order.pair).set(orderBook.getOrderCount());

    logger.info('Order cancelled', { orderId, pair: order.pair });

    return {
      success: true,
      message: 'Order cancelled successfully',
    };
  }

  /**
   * Get order book snapshot for a trading pair
   */
  getOrderBook(pair: string): OrderBookSnapshot | null {
    const orderBook = this.orderBooks.get(pair);

    if (!orderBook) {
      logger.warn('Order book not found', { pair });
      return null;
    }

    return orderBook.getSnapshot();
  }

  /**
   * Get all trading pairs with active order books
   */
  getActivePairs(): string[] {
    return Array.from(this.orderBooks.keys());
  }

  /**
   * Persist order to Redis
   */
  private async persistOrder(order: Order): Promise<void> {
    if (!this.isRedisConnected) {
      logger.warn('Redis not connected, skipping persistence');
      return;
    }

    try {
      const key = `order:${order.orderId}`;
      await this.redisClient.setEx(key, 86400, JSON.stringify(order)); // 24 hour TTL

      // Also maintain a sorted set for the order book
      const bookKey = `orderbook:${order.pair}:${order.side}`;
      const score = order.side === 'buy' ? -order.price : order.price; // Negative for buy to sort descending
      await this.redisClient.zAdd(bookKey, {
        score,
        value: order.orderId,
      });
    } catch (error) {
      logger.error('Failed to persist order to Redis', {
        orderId: order.orderId,
        error,
      });
    }
  }

  /**
   * Load order books from Redis on startup
   */
  async loadFromRedis(): Promise<void> {
    if (!this.isRedisConnected) {
      logger.warn('Redis not connected, skipping load');
      return;
    }

    try {
      logger.info('Loading order books from Redis...');

      // Scan for all order keys
      const keys = await this.redisClient.keys('order:*');

      for (const key of keys) {
        const orderData = await this.redisClient.get(key);
        if (orderData) {
          const order: Order = JSON.parse(orderData);

          // Only load active orders
          if (order.status === 'active') {
            const orderBook = this.getOrCreateOrderBook(order.pair);
            orderBook.addOrder(order);
          }
        }
      }

      logger.info('Order books loaded from Redis', {
        orderCount: keys.length,
        pairs: this.getActivePairs(),
      });
    } catch (error) {
      logger.error('Failed to load from Redis', { error });
    }
  }

  /**
   * Gracefully disconnect Redis
   */
  async disconnect(): Promise<void> {
    if (this.isRedisConnected) {
      await this.redisClient.quit();
      logger.info('Redis client disconnected');
    }
  }

  /**
   * Get health status
   */
  getHealth(): { status: string; redis: boolean; orderBooks: number } {
    return {
      status: 'ok',
      redis: this.isRedisConnected,
      orderBooks: this.orderBooks.size,
    };
  }
}

// Singleton instance
export const orderBookService = new OrderBookService();
