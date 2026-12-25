import { env } from '../config/env.js';
import * as authService from '../services/authService.js';
import * as passwordResetService from '../services/passwordResetService.js';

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

/** Gives the same reply whether or not the account exists. */
export function forgotPassword(req, res) {
  passwordResetService.requestReset(req.valid.body.email);
  res.status(202).json({});
}

export async function resetPassword(req, res) {
  await passwordResetService.resetPassword(req.valid.body);
  res.json({});
}

export function me(req, res) {
  res.json({ user: req.user });
}
