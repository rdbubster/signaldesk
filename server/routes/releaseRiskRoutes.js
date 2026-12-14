import { Router } from 'express';
import { getReleaseRisk } from '../controllers/releaseRiskController.js';

const router = Router();
router.get('/', getReleaseRisk);

export default router;
