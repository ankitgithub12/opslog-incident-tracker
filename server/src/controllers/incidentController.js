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

export async function changeStatus(req, res) {
  const { params, body } = req.valid;
  res.json({ incident: await incidentService.changeStatus(params.id, body, req.user.id) });
}

export async function assignIncident(req, res) {
  const { params, body } = req.valid;
  res.json({ incident: await incidentService.assignIncident(params.id, body.assigneeId, req.user.id) });
}

export async function addComment(req, res) {
  const { params, body } = req.valid;
  const incident = await incidentService.addComment(params.id, body.message, req.user.id);
  res.status(201).json({ incident });
}
