const SCRIPT_URL = 'https://accounts.google.com/gsi/client';
const FAILED = 'Google sign-in failed. Please try again.';
let loading = null;

/** Loads Google's sign-in script once. A failed load is forgotten, so the next call tries again. */
export function loadGoogle() {
  loading ??= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = SCRIPT_URL;
    script.async = true;
    script.onload = resolve;
    script.onerror = () => {
      loading = null;
      script.remove();
      reject(new Error("Can't reach Google. Check your connection and try again."));
    };
    document.head.append(script);
  });
  return loading;
}

/** Opens Google's sign-in window. Resolves to a one-time code, or null if the person closes it. */
export async function askGoogle(clientId) {
  await loadGoogle();
  // Google sends this back unchanged, which shows the reply belongs to this request.
  const state = crypto.randomUUID();

  return new Promise((resolve, reject) => {
    window.google.accounts.oauth2
      .initCodeClient({
        client_id: clientId,
        scope: 'openid email profile',
        ux_mode: 'popup',
        state,
        callback: (reply) => {
          if (reply.error === 'access_denied') resolve(null);
          else if (reply.error || reply.state !== state) reject(new Error(FAILED));
          else resolve(reply.code);
        },
        error_callback: ({ type }) => {
          if (type === 'popup_closed') resolve(null);
          else if (type === 'popup_failed_to_open') {
            reject(new Error('Your browser blocked the Google window. Allow pop-ups and try again.'));
          } else reject(new Error(FAILED));
        },
      })
      .requestCode();
  });
}
