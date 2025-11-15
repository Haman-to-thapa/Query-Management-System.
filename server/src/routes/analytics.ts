import express from 'express';
import {
  getAnalyticsOverview,
  getQueryVolume,
  getResponseTimeTrends,
  exportAnalytics
} from '../controllers/analyticsController';
import { authenticate } from '../middleware/auth';

const router = express.Router();

// All routes require authentication
router.use(authenticate);

// Analytics routes
router.get('/overview', getAnalyticsOverview);
router.get('/query-volume', getQueryVolume);
router.get('/response-time-trends', getResponseTimeTrends);
router.get('/export', exportAnalytics);

export default router;