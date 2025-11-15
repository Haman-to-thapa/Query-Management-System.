import express from 'express';
import {
  createTeam,
  getTeams,
  getTeam,
  updateTeam,
  deleteTeam,
  addTeamMember,
  removeTeamMember,
  getAvailableUsers,
  getTeamPerformance
} from '../controllers/teamController';
import { authenticate, authorize } from '../middleware/auth';

const router = express.Router();

// All routes require authentication
router.use(authenticate);

// Team CRUD routes
router.post('/', authorize('admin', 'manager'), createTeam);
router.get('/', getTeams);
router.get('/:id', getTeam);
router.put('/:id', authorize('admin', 'manager'), updateTeam);
router.delete('/:id', authorize('admin'), deleteTeam);

// Team member management
router.post('/:id/members', authorize('admin', 'manager'), addTeamMember);
router.delete('/:id/members/:userId', authorize('admin', 'manager'), removeTeamMember);

// Utility routes
router.get('/available/users', getAvailableUsers);
router.get('/:id/performance', getTeamPerformance);

export default router;