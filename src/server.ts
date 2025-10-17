import express, { Application } from 'express';
import { createServer, Server } from 'http';
import dotenv from 'dotenv';
import orderRoutes, { healthRouter, metricsRouter } from './routes/orderRoutes';
import { errorHandler } from './middleware/errorHandler';
import { orderBookService } from './services';
import { WebSocketServer } from './websocket';
import { logger } from './utils';

// Load environment variables
dotenv.config();

const PORT = process.env.PORT || 3000;
const NODE_ENV = process.env.NODE_ENV || 'development';

class OrderBookServer {
  private app: Application;
  private server: Server;
  private wsServer: WebSocketServer;

  constructor() {
    this.app = express();
    this.server = createServer(this.app);
    this.wsServer = new WebSocketServer(this.server);

    this.setupMiddleware();
    this.setupRoutes();
    this.setupErrorHandling();
  }

  private setupMiddleware(): void {
    this.app.use(express.json());
    this.app.use(express.urlencoded({ extended: true }));

    // log requests in dev mode
    if (NODE_ENV === 'development') {
      this.app.use((req, _res, next) => {
        logger.debug(`${req.method} ${req.path}`, { body: req.body, query: req.query });
        next();
      });
    }
  }

  private setupRoutes(): void {
    // Health and metrics endpoints (no prefix)
    this.app.use(healthRouter);
    this.app.use(metricsRouter);

    // API routes
    this.app.use('/api', orderRoutes);

    // Root endpoint
    this.app.get('/', (_req, res) => {
      res.json({
        service: 'Order Book Management System',
        version: '1.0.0',
        endpoints: {
          health: '/health',
          metrics: '/metrics',
          api: {
            placeOrder: 'POST /api/orders',
            getOrderBook: 'GET /api/orderbook/:pair',
            cancelOrder: 'DELETE /api/orders/:orderId',
          },
          websocket: {
            url: `ws://localhost:${PORT}`,
            protocol: 'Subscribe with {"type":"subscribe","pair":"BTC-USD"}',
          },
        },
      });
    });

    // 404 handler
    this.app.use((_req, res) => {
      res.status(404).json({
        error: 'Not found',
        message: 'The requested endpoint does not exist',
      });
    });
  }

  private setupErrorHandling(): void {
    this.app.use(errorHandler);
  }

  private setupWebSocketBroadcast(): void {
    // hook into order service to broadcast updates over websocket
    const originalPlaceOrder = orderBookService.placeOrder.bind(orderBookService);
    const originalCancelOrder = orderBookService.cancelOrder.bind(orderBookService);

    orderBookService.placeOrder = async (request) => {
      const response = await originalPlaceOrder(request);

      const orderBook = orderBookService.getOrderBook(request.pair);
      if (orderBook) {
        this.wsServer.broadcast({
          type: 'orderbook_update',
          pair: request.pair,
          data: orderBook,
          timestamp: Date.now(),
        });
      }

      return response;
    };

    orderBookService.cancelOrder = async (orderId) => {
      const response = await originalCancelOrder(orderId);

      if (response.success) {
        // TODO: this is inefficient - broadcasts to all pairs
        // should track which pair the order belongs to
        const pairs = orderBookService.getActivePairs();
        for (const pair of pairs) {
          const orderBook = orderBookService.getOrderBook(pair);
          if (orderBook) {
            this.wsServer.broadcast({
              type: 'orderbook_update',
              pair,
              data: orderBook,
              timestamp: Date.now(),
            });
          }
        }
      }

      return response;
    };
  }

  async start(): Promise<void> {
    try {
      // Load existing orders from Redis
      await orderBookService.loadFromRedis();

      // Setup WebSocket broadcasting
      this.setupWebSocketBroadcast();

      // Start server
      this.server.listen(PORT, () => {
        logger.info(`Order Book Management System started`, {
          port: PORT,
          environment: NODE_ENV,
          wsClients: this.wsServer.getClientCount(),
        });
        logger.info(`REST API available at http://localhost:${PORT}`);
        logger.info(`WebSocket available at ws://localhost:${PORT}`);
        logger.info(`Health check: http://localhost:${PORT}/health`);
        logger.info(`Metrics: http://localhost:${PORT}/metrics`);
      });

      // Graceful shutdown
      process.on('SIGTERM', () => this.shutdown());
      process.on('SIGINT', () => this.shutdown());
    } catch (error) {
      logger.error('Failed to start server', { error });
      process.exit(1);
    }
  }

  private async shutdown(): Promise<void> {
    logger.info('Shutting down gracefully...');

    // Close WebSocket server
    this.wsServer.close();

    // Close HTTP server
    this.server.close(() => {
      logger.info('HTTP server closed');
    });

    // Disconnect from Redis
    await orderBookService.disconnect();

    logger.info('Shutdown complete');
    process.exit(0);
  }
}

// Start the server
const server = new OrderBookServer();
server.start();
