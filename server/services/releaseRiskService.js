import Incident from '../models/Incident.js';

export const SEVERITY_WEIGHTS = {
  Critical: 40,
  High: 20,
  Medium: 5,
  Low: 0,
};

export async function calculateReleaseRisk() {
  const unresolved = await Incident.find({ status: { $ne: 'Resolved' } })
    .populate('service', 'name environment status')
    .sort({ createdAt: -1 });

  const counts = {
    Critical: 0,
    High: 0,
    Medium: 0,
    Low: 0,
  };

  for (const inc of unresolved) {
    if (counts[inc.severity] !== undefined) {
      counts[inc.severity] += 1;
    }
  }

  const breakdown = Object.entries(SEVERITY_WEIGHTS).map(([severity, weight]) => {
    const count = counts[severity];
    return {
      severity,
      count,
      pointsPerIncident: weight,
      totalPoints: count * weight,
    };
  });

  const rawScore = breakdown.reduce((sum, item) => sum + item.totalPoints, 0);
  const score = Math.min(rawScore, 100);

  let riskLevel = 'Low';
  let recommendation = 'No blocking incidents detected. System is ready for release.';

  if (score >= 50) {
    riskLevel = 'High';
    recommendation =
      'Hold release. Resolve active Critical and High severity incidents before deploying.';
  } else if (score >= 20) {
    riskLevel = 'Moderate';
    recommendation =
      'Proceed with caution. Review active High or Medium incidents with service owners before release.';
  }

  return {
    score,
    rawScore,
    capped: rawScore > 100,
    riskLevel,
    recommendation,
    unresolvedCount: unresolved.length,
    breakdown,
    contributingIncidents: unresolved.map((inc) => ({
      _id: inc._id,
      incidentCode: inc.incidentCode,
      title: inc.title,
      severity: inc.severity,
      status: inc.status,
      owner: inc.owner,
      serviceName: inc.service?.name || 'Unknown Service',
      points: SEVERITY_WEIGHTS[inc.severity] ?? 0,
      createdAt: inc.createdAt,
    })),
  };
}
