import { Request, Response } from 'express';
import { orderBookService } from '../services';
import { CreateOrderRequest } from '../models';
import { logger, createOrderSchema, pairParamSchema, orderIdParamSchema } from '../utils';

/**
 * POST /api/orders - Place a new order
 */
export const placeOrder = async (req: Request, res: Response): Promise<void> => {
  try {
    // Validate request body
    const { error, value } = createOrderSchema.validate(req.body);
    if (error) {
      res.status(400).json({
        error: 'Validation error',
        details: error.details.map((d) => d.message),
      });
      return;
    }

    const request: CreateOrderRequest = value;
    const response = await orderBookService.placeOrder(request);

    res.status(201).json(response);
  } catch (error) {
    logger.error('Error placing order', { error, body: req.body });
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to place order',
    });
  }
};

/**
 * GET /api/orderbook/:pair - Get order book snapshot
 */
export const getOrderBook = async (req: Request, res: Response): Promise<void> => {
  try {
    // Validate pair parameter
    const { error, value } = pairParamSchema.validate(req.params.pair);
    if (error) {
      res.status(400).json({
        error: 'Validation error',
        details: error.details.map((d) => d.message),
      });
      return;
    }

    const pair = value;
    const orderBook = orderBookService.getOrderBook(pair);

    if (!orderBook) {
      res.status(404).json({
        error: 'Not found',
        message: `Order book for pair ${pair} not found`,
      });
      return;
    }

    res.status(200).json(orderBook);
  } catch (error) {
    logger.error('Error getting order book', { error, pair: req.params.pair });
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to retrieve order book',
    });
  }
};

/**
 * DELETE /api/orders/:orderId - Cancel an order
 */
export const cancelOrder = async (req: Request, res: Response): Promise<void> => {
  try {
    // Validate orderId parameter
    const { error, value } = orderIdParamSchema.validate(req.params.orderId);
    if (error) {
      res.status(400).json({
        error: 'Validation error',
        details: error.details.map((d) => d.message),
      });
      return;
    }

    const orderId = value;
    const response = await orderBookService.cancelOrder(orderId);

    if (!response.success) {
      res.status(404).json(response);
      return;
    }

    res.status(200).json(response);
  } catch (error) {
    logger.error('Error cancelling order', { error, orderId: req.params.orderId });
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to cancel order',
    });
  }
};

/**
 * GET /health - Health check endpoint
 */
export const healthCheck = async (_req: Request, res: Response): Promise<void> => {
  try {
    const health = orderBookService.getHealth();
    res.status(200).json(health);
  } catch (error) {
    logger.error('Error in health check', { error });
    res.status(503).json({
      status: 'error',
      message: 'Service unavailable',
    });
  }
};

/**
 * GET /metrics - Prometheus metrics endpoint
 */
export const metricsEndpoint = async (_req: Request, res: Response): Promise<void> => {
  try {
    const { register } = await import('../utils/metrics');
    res.set('Content-Type', register.contentType);
    const metrics = await register.metrics();
    res.end(metrics);
  } catch (error) {
    logger.error('Error fetching metrics', { error });
    res.status(500).json({
      error: 'Failed to fetch metrics',
    });
  }
};
