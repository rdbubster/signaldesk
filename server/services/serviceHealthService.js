import Incident from '../models/Incident.js';
import Service from '../models/Service.js';

export async function syncServiceStatus(serviceId) {
  if (!serviceId) return null;

  const activeIncidents = await Incident.find({
    service: serviceId,
    status: { $ne: 'Resolved' },
  }).select('severity');

  let nextStatus = 'Operational';
  if (activeIncidents.some((inc) => inc.severity === 'Critical')) {
    nextStatus = 'Degraded';
  } else if (activeIncidents.some((inc) => inc.severity === 'High')) {
    nextStatus = 'Degraded';
  }

  return Service.findByIdAndUpdate(
    serviceId,
    { status: nextStatus },
    { new: true }
  );
}
