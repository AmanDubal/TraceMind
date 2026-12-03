import { Router } from 'express';
import { env } from '../config';
const router = Router();
router.get('/', (_req, res) => {
  if (!env.OPENROUTER_API_KEY) {
    return res.status(503).json({
      status: 'CONFIGURATION_ERROR',
      service: 'FlowPilot AI Coworker Observability Engine',
      error: 'OPENROUTER_API_KEY is not configured',
      timestamp: new Date()
    });
  }
  res.json({ status: 'UP', service: 'FlowPilot AI Coworker Observability Engine', timestamp: new Date() });
});
export default router;
