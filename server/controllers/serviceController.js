import Service from '../models/Service.js';
import Incident from '../models/Incident.js';
import { AppError } from '../middleware/errorHandler.js';

export async function listServices(req, res, next) {
  try {
    const services = await Service.find()
      .populate('dependencies', 'name status environment')
      .sort({ name: 1 })
      .lean();

    const activeCounts = await Incident.aggregate([
      { $match: { status: { $ne: 'Resolved' } } },
      { $group: { _id: '$service', count: { $sum: 1 } } },
    ]);

    const countMap = new Map(activeCounts.map((item) => [String(item._id), item.count]));

    const enriched = services.map((svc) => ({
      ...svc,
      activeIncidentCount: countMap.get(String(svc._id)) || 0,
    }));

    res.json(enriched);
  } catch (err) {
    next(err);
  }
}

export async function createService(req, res, next) {
  try {
    const { name, description, environment, dependencies } = req.body;
    if (!name || !name.trim()) {
      throw new AppError('Service name is required', 400);
    }

    const service = await Service.create({
      name: name.trim(),
      description: description?.trim() || '',
      environment: environment || 'Production',
      dependencies: Array.isArray(dependencies) ? dependencies : [],
    });

    res.status(201).json(service);
  } catch (err) {
    next(err);
  }
}

export async function getServiceById(req, res, next) {
  try {
    const service = await Service.findById(req.params.id).populate(
      'dependencies',
      'name status environment'
    );
    if (!service) {
      throw new AppError('Service not found', 404);
    }

    const incidents = await Incident.find({ service: service._id }).sort({
      createdAt: -1,
    });

    res.json({ service, incidents });
  } catch (err) {
    next(err);
  }
}
