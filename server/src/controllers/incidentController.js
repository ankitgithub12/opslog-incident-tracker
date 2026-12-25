import * as incidentService from '../services/incidentService.js';

export async function listIncidents(req, res) {
  res.json(await incidentService.listIncidents(req.valid.query));
}

export async function createIncident(req, res) {
  const incident = await incidentService.createIncident(req.valid.body, req.user.id);
  res.status(201).json({ incident });
}

export async function getIncident(req, res) {
  res.json({ incident: await incidentService.getIncident(req.valid.params.id) });
}
