import WebSocket, { WebSocketServer as WSServer } from 'ws';
import { Server } from 'http';
import { OrderBookUpdate } from '../models';
import { logger, websocketConnections, websocketMessages } from '../utils';

interface ClientSubscription {
  ws: WebSocket;
  pairs: Set<string>;
}

export class WebSocketServer {
  private wss: WSServer;
  private clients: Map<WebSocket, ClientSubscription> = new Map();

  constructor(server: Server) {
    this.wss = new WSServer({ server });
    this.setupWebSocketServer();
  }

  private setupWebSocketServer(): void {
    this.wss.on('connection', (ws: WebSocket) => {
      logger.info('New WebSocket connection established');

      // Initialize client subscription
      this.clients.set(ws, {
        ws,
        pairs: new Set(),
      });

      websocketConnections.inc();

      // Handle incoming messages from client
      ws.on('message', (message: string) => {
        try {
          const data = JSON.parse(message.toString());
          this.handleClientMessage(ws, data);
        } catch (error) {
          logger.error('Error parsing WebSocket message', { error, message });
          ws.send(
            JSON.stringify({
              type: 'error',
              message: 'Invalid message format',
            })
          );
        }
      });

      // Handle client disconnect
      ws.on('close', () => {
        logger.info('WebSocket connection closed');
        this.clients.delete(ws);
        websocketConnections.dec();
      });

      // Handle errors
      ws.on('error', (error) => {
        logger.error('WebSocket error', { error });
      });

      // Send welcome message
      ws.send(
        JSON.stringify({
          type: 'connected',
          message: 'Connected to Order Book WebSocket',
          timestamp: Date.now(),
        })
      );
    });

    logger.info('WebSocket server initialized');
  }

  private handleClientMessage(ws: WebSocket, data: any): void {
    const client = this.clients.get(ws);
    if (!client) return;

    switch (data.type) {
      case 'subscribe':
        if (data.pair) {
          client.pairs.add(data.pair);
          logger.info('Client subscribed to pair', { pair: data.pair });
          ws.send(
            JSON.stringify({
              type: 'subscribed',
              pair: data.pair,
              timestamp: Date.now(),
            })
          );
        }
        break;

      case 'unsubscribe':
        if (data.pair) {
          client.pairs.delete(data.pair);
          logger.info('Client unsubscribed from pair', { pair: data.pair });
          ws.send(
            JSON.stringify({
              type: 'unsubscribed',
              pair: data.pair,
              timestamp: Date.now(),
            })
          );
        }
        break;

      case 'ping':
        ws.send(
          JSON.stringify({
            type: 'pong',
            timestamp: Date.now(),
          })
        );
        break;

      default:
        ws.send(
          JSON.stringify({
            type: 'error',
            message: `Unknown message type: ${data.type}`,
          })
        );
    }
  }

  /**
   * Broadcast order book update to subscribed clients
   */
  broadcast(update: OrderBookUpdate): void {
    let sentCount = 0;

    for (const [ws, client] of this.clients.entries()) {
      // Only send to clients subscribed to this pair
      if (client.pairs.has(update.pair) && ws.readyState === WebSocket.OPEN) {
        try {
          ws.send(JSON.stringify(update));
          sentCount++;
        } catch (error) {
          logger.error('Error sending WebSocket message', { error, pair: update.pair });
        }
      }
    }

    if (sentCount > 0) {
      websocketMessages.labels(update.pair).inc(sentCount);
      logger.debug('Broadcast order book update', {
        pair: update.pair,
        clients: sentCount,
      });
    }
  }

  /**
   * Get number of connected clients
   */
  getClientCount(): number {
    return this.clients.size;
  }

  /**
   * Get subscription statistics
   */
  getStats(): { totalClients: number; subscriptions: Record<string, number> } {
    const subscriptions: Record<string, number> = {};

    for (const client of this.clients.values()) {
      for (const pair of client.pairs) {
        subscriptions[pair] = (subscriptions[pair] || 0) + 1;
      }
    }

    return {
      totalClients: this.clients.size,
      subscriptions,
    };
  }

  /**
   * Close all connections and shutdown server
   */
  close(): void {
    logger.info('Closing WebSocket server');

    for (const ws of this.clients.keys()) {
      ws.close();
    }

    this.wss.close();
  }
}
