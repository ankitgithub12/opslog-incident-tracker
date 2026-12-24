import { NAME_COLLATION, Service } from '../models/Service.js';
import { AppError } from '../utils/AppError.js';

/** Includes inactive services, so the admin can reactivate them. */
export function listServices() {
  return Service.find().sort({ name: 1 }).collation(NAME_COLLATION);
}

export function createService(data) {
  return Service.create(data);
}

export async function updateService(id, changes) {
  const service = await Service.findByIdAndUpdate(id, changes, {
    returnDocument: 'after',
    runValidators: true,
  });
  if (!service) throw new AppError(404, 'NOT_FOUND', 'Service not found');
  return service;
}
