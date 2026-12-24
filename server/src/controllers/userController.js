import * as authService from '../services/authService.js';

export async function listUsers(req, res) {
  res.json({ users: await authService.listUsers() });
}
