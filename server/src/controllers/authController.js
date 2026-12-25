import { env } from '../config/env.js';
import * as authService from '../services/authService.js';

export async function register(req, res) {
  res.status(201).json(await authService.register(req.valid.body));
}

export async function login(req, res) {
  res.json(await authService.login(req.valid.body));
}

/** The client ID is public. The page needs it to open Google's sign-in window. */
export function googleSettings(req, res) {
  res.json({ clientId: env.GOOGLE_CLIENT_ID || null });
}

export async function loginWithGoogle(req, res) {
  res.json(await authService.loginWithGoogle(req.valid.body.code));
}

export function me(req, res) {
  res.json({ user: req.user });
}
