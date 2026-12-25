import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const ISSUERS = ['https://accounts.google.com', 'accounts.google.com'];

const rejected = () => new AppError(401, 'UNAUTHENTICATED', 'Google sign-in failed. Please try again.');
const unavailable = () => new AppError(502, 'GOOGLE_UNAVAILABLE', "Can't sign in with Google right now. Please try again.");

/**
 * Swaps the one-time code from Google's sign-in window for the person's details.
 * The ID token comes straight from Google over HTTPS, so its signature doesn't need checking,
 * but it must be meant for this app and for an email address Google has verified.
 */
export async function getGoogleProfile(code) {
  if (!env.GOOGLE_CLIENT_ID) {
    throw new AppError(503, 'GOOGLE_NOT_CONNECTED', "Google sign-in isn't connected yet.");
  }

  let response;
  let body;
  try {
    response = await fetch(TOKEN_URL, {
      method: 'POST',
      body: new URLSearchParams({
        code,
        client_id: env.GOOGLE_CLIENT_ID,
        client_secret: env.GOOGLE_CLIENT_SECRET,
        // The fixed value Google expects when the code comes from its pop-up window.
        redirect_uri: 'postmessage',
        grant_type: 'authorization_code',
      }),
      signal: AbortSignal.timeout(10_000),
    });
    body = await response.json();
  } catch (err) {
    console.error(`Could not reach Google: ${err.message}`);
    throw unavailable();
  }

  // A used, expired or made-up code. Anything else is a problem with our settings or with Google.
  if (body.error === 'invalid_grant') throw rejected();
  if (!response.ok) {
    console.error(`Google refused the sign-in request: ${body.error}`);
    throw unavailable();
  }

  const claims = jwt.decode(body.id_token ?? '');
  if (claims?.aud !== env.GOOGLE_CLIENT_ID || !ISSUERS.includes(claims.iss)) throw rejected();
  if (claims.email_verified !== true) throw rejected();

  const name = (claims.name ?? '').trim().slice(0, 80);
  return { googleId: claims.sub, email: claims.email, name: name.length >= 2 ? name : claims.email.split('@')[0] };
}
