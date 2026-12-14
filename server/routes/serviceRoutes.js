import { Router } from 'express';
import {
  listServices,
  createService,
  getServiceById,
} from '../controllers/serviceController.js';

const router = Router();
router.get('/', listServices);
router.post('/', createService);
router.get('/:id', getServiceById);

export default router;
