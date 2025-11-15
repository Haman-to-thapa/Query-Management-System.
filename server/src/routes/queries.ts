import express from 'express';
import {
  createQuery,
  getQueries,
  getQuery,
  updateQuery,
  deleteQuery,
  getQueryStats
} from '../controllers/queryController';
import { authenticate, authorize } from '../middleware/auth';

const router = express.Router();

// All routes require authentication
router.use(authenticate);

// Query stats - available to all authenticated users
router.get('/stats', getQueryStats);

// CRUD routes
router.post('/', createQuery);
router.get('/', getQueries);
router.get('/:id', getQuery);
router.put('/:id', updateQuery);
router.delete('/:id', authorize('admin', 'manager'), deleteQuery); // Only admins and managers can delete

export default router;