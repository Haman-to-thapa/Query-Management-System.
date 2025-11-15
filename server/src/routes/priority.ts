import express from 'express';
import {
  analyzePriority,
  updatePriority,
  bulkUpdatePriority,
  getEscalationRules,
  updateEscalationRules,
  triggerEscalationCheck,
  getEscalationStats
} from '../controllers/priorityController';
import { authenticate, authorize } from '../middleware/auth';

const router = express.Router();

// All routes require authentication
router.use(authenticate);

// Priority analysis and management
router.get('/analyze/:id', analyzePriority);
router.put('/update/:id', updatePriority);
router.post('/bulk-update', bulkUpdatePriority);

// Escalation management
router.get('/escalation/rules', getEscalationRules);
router.put('/escalation/rules', authorize('admin', 'manager'), updateEscalationRules);
router.post('/escalation/check', authorize('admin', 'manager'), triggerEscalationCheck);
router.get('/escalation/stats', getEscalationStats);

export default router;