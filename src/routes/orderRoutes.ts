import { Router } from 'express';
import { placeOrder, getOrderBook, cancelOrder, healthCheck, metricsEndpoint } from '../controllers';
import { metricsMiddleware } from '../middleware/metricsMiddleware';

const router = Router();

// Apply metrics middleware to all routes
router.use(metricsMiddleware);

// Order endpoints
router.post('/orders', placeOrder);
router.get('/orderbook/:pair', getOrderBook);
router.delete('/orders/:orderId', cancelOrder);

export default router;

// Export health and metrics routes separately (no /api prefix)
export const healthRouter = Router();
healthRouter.get('/health', healthCheck);

export const metricsRouter = Router();
metricsRouter.get('/metrics', metricsEndpoint);
