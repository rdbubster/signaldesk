import Incident from '../models/Incident.js';
import IncidentEvent from '../models/IncidentEvent.js';
import Service from '../models/Service.js';
import { AppError } from '../middleware/errorHandler.js';
import {
  isValidTransition,
  getNextAllowedStatuses,
} from '../services/incidentLifecycle.js';
import { syncServiceStatus } from '../services/serviceHealthService.js';

async function generateIncidentCode() {
  const count = await Incident.countDocuments();
  return `INC-${1001 + count}`;
}

export async function listIncidents(req, res, next) {
  try {
    const { status, severity, service, search } = req.query;
    const filter = {};

    if (status && status !== 'All') filter.status = status;
    if (severity && severity !== 'All') filter.severity = severity;
    if (service && service !== 'All') filter.service = service;
    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [
        { title: regex },
        { incidentCode: regex },
        { owner: regex },
        { description: regex },
      ];
    }

    const incidents = await Incident.find(filter)
      .populate('service', 'name environment status')
      .sort({ createdAt: -1 });

    res.json(incidents);
  } catch (err) {
    next(err);
  }
}

export async function createIncident(req, res, next) {
  try {
    const { title, description, service, severity, owner, environment } = req.body;

    if (!title || !description || !service || !severity) {
      throw new AppError('Title, description, service, and severity are required', 400);
    }

    const serviceDoc = await Service.findById(service);
    if (!serviceDoc) {
      throw new AppError('Selected service does not exist', 404);
    }

    const incidentCode = await generateIncidentCode();

    const incident = await Incident.create({
      incidentCode,
      title: title.trim(),
      description: description.trim(),
      service: serviceDoc._id,
      severity,
      status: 'Open',
      owner: owner?.trim() || 'Unassigned',
      environment: environment || serviceDoc.environment || 'Production',
    });

    await IncidentEvent.create({
      incident: incident._id,
      eventType: 'CREATED',
      message: `Incident reported for ${serviceDoc.name} with ${severity} severity.`,
      author: owner?.trim() || 'On-Call Engineer',
    });

    await syncServiceStatus(serviceDoc._id);

    const populated = await Incident.findById(incident._id).populate(
      'service',
      'name environment status'
    );

    res.status(201).json(populated);
  } catch (err) {
    next(err);
  }
}

export async function getIncidentById(req, res, next) {
  try {
    const incident = await Incident.findById(req.params.id).populate(
      'service',
      'name description environment status'
    );

    if (!incident) {
      throw new AppError('Incident not found', 404);
    }

    const events = await IncidentEvent.find({ incident: incident._id }).sort({
      createdAt: 1,
    });

    res.json({
      incident,
      events,
      allowedNextStatuses: getNextAllowedStatuses(incident.status),
    });
  } catch (err) {
    next(err);
  }
}

export async function updateIncident(req, res, next) {
  try {
    const { owner, severity, title, description } = req.body;
    const incident = await Incident.findById(req.params.id);

    if (!incident) {
      throw new AppError('Incident not found', 404);
    }

    const previousOwner = incident.owner;

    if (title !== undefined) incident.title = title.trim();
    if (description !== undefined) incident.description = description.trim();
    if (severity !== undefined) incident.severity = severity;
    if (owner !== undefined) incident.owner = owner.trim() || 'Unassigned';

    await incident.save();

    if (owner !== undefined && owner.trim() !== previousOwner) {
      await IncidentEvent.create({
        incident: incident._id,
        eventType: 'OWNER_ASSIGNED',
        message: `Ownership updated from ${previousOwner} to ${incident.owner}.`,
        author: incident.owner,
      });
    }

    await syncServiceStatus(incident.service);

    const updated = await Incident.findById(incident._id).populate(
      'service',
      'name environment status'
    );

    res.json(updated);
  } catch (err) {
    next(err);
  }
}

export async function updateIncidentStatus(req, res, next) {
  try {
    const { status, note, author } = req.body;
    const incident = await Incident.findById(req.params.id);

    if (!incident) {
      throw new AppError('Incident not found', 404);
    }

    if (!status) {
      throw new AppError('Target status is required', 400);
    }

    if (!isValidTransition(incident.status, status)) {
      const allowed = getNextAllowedStatuses(incident.status);
      const hint = allowed.length
        ? `Allowed next status: ${allowed.join(', ')}`
        : 'Resolved incidents cannot transition further.';
      throw new AppError(
        `Invalid status transition from ${incident.status} to ${status}. ${hint}`,
        400
      );
    }

    const previousStatus = incident.status;
    incident.status = status;
    if (status === 'Resolved') {
      incident.resolvedAt = new Date();
    }
    await incident.save();

    const defaultMsg = `Status moved from ${previousStatus} to ${status}.`;
    await IncidentEvent.create({
      incident: incident._id,
      eventType: 'STATUS_CHANGED',
      message: note?.trim() ? `${defaultMsg} ${note.trim()}` : defaultMsg,
      author: author?.trim() || incident.owner || 'Engineer',
      metadata: { from: previousStatus, to: status },
    });

    await syncServiceStatus(incident.service);

    const populated = await Incident.findById(incident._id).populate(
      'service',
      'name environment status'
    );

    res.json({
      incident: populated,
      allowedNextStatuses: getNextAllowedStatuses(populated.status),
    });
  } catch (err) {
    next(err);
  }
}

export async function addIncidentEvent(req, res, next) {
  try {
    const { message, author } = req.body;
    const incident = await Incident.findById(req.params.id);

    if (!incident) {
      throw new AppError('Incident not found', 404);
    }

    if (!message || !message.trim()) {
      throw new AppError('Investigation update message is required', 400);
    }

    const event = await IncidentEvent.create({
      incident: incident._id,
      eventType: 'NOTE_ADDED',
      message: message.trim(),
      author: author?.trim() || incident.owner || 'Engineer',
    });

    res.status(201).json(event);
  } catch (err) {
    next(err);
  }
}

export async function savePostmortem(req, res, next) {
  try {
    const { rootCause, resolution, preventiveAction, lessonsLearned, author } = req.body;
    const incident = await Incident.findById(req.params.id);

    if (!incident) {
      throw new AppError('Incident not found', 404);
    }

    if (incident.status !== 'Resolved') {
      throw new AppError('Postmortem can only be saved once the incident is Resolved', 400);
    }

    if (!rootCause?.trim() || !resolution?.trim()) {
      throw new AppError('Root cause and resolution summary are required', 400);
    }

    incident.postmortem = {
      rootCause: rootCause.trim(),
      resolution: resolution.trim(),
      preventiveAction: preventiveAction?.trim() || '',
      lessonsLearned: lessonsLearned?.trim() || '',
      documentedAt: new Date(),
    };

    await incident.save();

    await IncidentEvent.create({
      incident: incident._id,
      eventType: 'POSTMORTEM_SAVED',
      message: `Postmortem recorded. Root cause: ${rootCause.trim()}`,
      author: author?.trim() || incident.owner || 'Engineer',
    });

    res.json(incident);
  } catch (err) {
    next(err);
  }
}
