import { Request, Response, NextFunction } from 'express';
import { recordApiLatency } from '../utils';

/**
 * Middleware to record API latency metrics
 */
export const metricsMiddleware = (req: Request, res: Response, next: NextFunction): void => {
  const start = Date.now();

  // Record metrics after response is sent
  res.on('finish', () => {
    const duration = Date.now() - start;
    const endpoint = req.route?.path || req.path;
    recordApiLatency(req.method, endpoint, res.statusCode, duration);
  });

  next();
};
