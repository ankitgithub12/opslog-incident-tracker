import * as profileService from '../services/profileService.js';

export async function getProfile(req, res) {
  res.json(await profileService.getProfile(req.user.id));
}

export async function updateProfile(req, res) {
  res.json({ user: await profileService.updateProfile(req.user.id, req.valid.body) });
}

export async function markTourSeen(req, res) {
  await profileService.markTourSeen(req.user.id);
  res.json({});
}

export async function changePassword(req, res) {
  res.json({ token: await profileService.changePassword(req.user.id, req.valid.body) });
}
