import { env } from '../config/env.js';

const SEND_URL = 'https://api.brevo.com/v3/smtp/email';

/** Emails a password reset link using the Brevo template, which sets the sender and the wording. */
export async function sendResetEmail({ name, email }, resetLink) {
  const response = await fetch(SEND_URL, {
    method: 'POST',
    headers: { 'api-key': env.BREVO_API_KEY, 'content-type': 'application/json' },
    body: JSON.stringify({
      to: [{ email }],
      templateId: env.BREVO_RESET_TEMPLATE_ID,
      params: {
        // Anyone can register with any name, so a name can't be used to put links or HTML in an email.
        name: name.replace(/[^\p{L}\p{M} '-]/gu, '').trim() || 'there',
        resetLink,
      },
    }),
    signal: AbortSignal.timeout(10_000),
  });

  if (!response.ok) {
    const { code, message } = await response.json().catch(() => ({}));
    throw new Error(`Brevo replied ${response.status} ${code ?? ''}: ${message ?? 'no details'}`);
  }
}
