import * as serviceService from '../services/serviceService.js';

export async function listServices(req, res) {
  res.json({ services: await serviceService.listServices() });
}

export async function createService(req, res) {
  res.status(201).json({ service: await serviceService.createService(req.valid.body) });
}

export async function updateService(req, res) {
  const { params, body } = req.valid;
  res.json({ service: await serviceService.updateService(params.id, body) });
}
