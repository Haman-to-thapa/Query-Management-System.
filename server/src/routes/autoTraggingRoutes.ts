import express from 'express';
import {
  autoTagQuery,
  bulkAutoTag,
  getTaggingRules,
  updateTaggingRules,
  getPopularTags,
  applyCustomTaggingRules
} from '../controllers/taggingController';
import { authenticate, authorize } from '../middleware/auth';

const router = express.Router();

// All routes require authentication
router.use(authenticate);

// Auto-tagging routes
router.post('/auto-tag/:id', autoTagQuery);
router.post('/bulk-auto-tag', bulkAutoTag);
router.post('/custom-rules/:id', applyCustomTaggingRules);

// Tag management routes
router.get('/rules', getTaggingRules);
router.put('/rules', authorize('admin', 'manager'), updateTaggingRules);
router.get('/popular', getPopularTags);

export default router;