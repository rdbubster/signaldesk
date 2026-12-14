import { calculateReleaseRisk } from '../services/releaseRiskService.js';

export async function getReleaseRisk(req, res, next) {
  try {
    const report = await calculateReleaseRisk();
    res.json(report);
  } catch (err) {
    next(err);
  }
}
