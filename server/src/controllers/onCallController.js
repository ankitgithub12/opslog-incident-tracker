import * as onCallService from '../services/onCallService.js';

export async function getSchedule(req, res) {
  res.json(await onCallService.getSchedule(req.valid.query.days));
}

export async function setRota(req, res) {
  await onCallService.setRota(req.valid.body.members);
  res.json({});
}

export async function setShift(req, res) {
  await onCallService.setShift(req.valid.params.day, req.valid.body.userId);
  res.json({});
}
