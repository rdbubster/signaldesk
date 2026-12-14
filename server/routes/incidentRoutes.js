import { Router } from 'express';
import {
  listIncidents,
  createIncident,
  getIncidentById,
  updateIncident,
  updateIncidentStatus,
  addIncidentEvent,
  savePostmortem,
} from '../controllers/incidentController.js';

const router = Router();
router.get('/', listIncidents);
router.post('/', createIncident);
router.get('/:id', getIncidentById);
router.patch('/:id', updateIncident);
router.patch('/:id/status', updateIncidentStatus);
router.post('/:id/events', addIncidentEvent);
router.post('/:id/postmortem', savePostmortem);

export default router;
