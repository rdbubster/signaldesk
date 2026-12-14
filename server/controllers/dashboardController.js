import Incident from '../models/Incident.js';
import Service from '../models/Service.js';
import { calculateReleaseRisk } from '../services/releaseRiskService.js';

export async function getDashboardData(req, res, next) {
  try {
    const [incidents, services, releaseRisk] = await Promise.all([
      Incident.find()
        .populate('service', 'name environment status')
        .sort({ createdAt: -1 }),
      Service.find().sort({ name: 1 }),
      calculateReleaseRisk(),
    ]);

    const totalIncidents = incidents.length;
    const activeIncidents = incidents.filter((i) => i.status !== 'Resolved').length;
    const resolvedIncidents = incidents.filter((i) => i.status === 'Resolved').length;
    const criticalActive = incidents.filter(
      (i) => i.status !== 'Resolved' && i.severity === 'Critical'
    ).length;

    const severityDistribution = ['Critical', 'High', 'Medium', 'Low'].map((level) => ({
      severity: level,
      active: incidents.filter((i) => i.severity === level && i.status !== 'Resolved').length,
      resolved: incidents.filter((i) => i.severity === level && i.status === 'Resolved').length,
      total: incidents.filter((i) => i.severity === level).length,
    }));

    res.json({
      summary: {
        totalIncidents,
        activeIncidents,
        criticalActive,
        resolvedIncidents,
        totalServices: services.length,
        degradedServices: services.filter((s) => s.status !== 'Operational').length,
      },
      severityDistribution,
      releaseRisk: {
        score: releaseRisk.score,
        riskLevel: releaseRisk.riskLevel,
        recommendation: releaseRisk.recommendation,
        unresolvedCount: releaseRisk.unresolvedCount,
      },
      services,
      recentIncidents: incidents.slice(0, 6),
    });
  } catch (err) {
    next(err);
  }
}
