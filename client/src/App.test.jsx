import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getToken, setToken } from './api/client.js';
import { App } from './App.jsx';
import { mockApi } from './test/mockApi.js';

const asha = { id: '1', name: 'Asha', email: 'asha@example.com', role: 'engineer', tourSeenAt: '2026-01-01T00:00:00Z' };
const unauthenticated = (message) => [401, { error: { code: 'UNAUTHENTICATED', message } }];

function renderApp(path = '/') {
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
  return userEvent.setup();
}

async function fillLogin(user) {
  await user.type(await screen.findByLabelText('Email'), 'asha@example.com');
  await user.type(screen.getByLabelText('Password'), 'correct-horse');
  await user.click(screen.getByRole('button', { name: 'Log in' }));
}

afterEach(() => vi.restoreAllMocks());

describe('App', () => {
  it('shows login when a logged-out visitor opens a protected page', async () => {
    renderApp('/');

    expect(await screen.findByRole('heading', { name: 'Log in' })).toBeInTheDocument();
  });

  it('logs in and opens the dashboard', async () => {
    mockApi({ 'POST /api/auth/login': [200, { token: 'abc', user: asha }] });
    const user = renderApp('/login');

    await fillLogin(user);

    expect(await screen.findByRole('heading', { name: 'Dashboard' })).toBeInTheDocument();
    expect(screen.getByText('Asha')).toBeInTheDocument();
    expect(getToken()).toBe('abc');
  });

  it('shows why login failed and keeps the typed email', async () => {
    mockApi({ 'POST /api/auth/login': unauthenticated('Incorrect email or password') });
    const user = renderApp('/login');

    await fillLogin(user);

    expect(await screen.findByRole('alert')).toHaveTextContent('Incorrect email or password');
    expect(screen.getByLabelText('Email')).toHaveValue('asha@example.com');
  });

  it('shows field errors from the server when registering', async () => {
    mockApi({
      'POST /api/auth/register': [
        409,
        { error: { code: 'DUPLICATE', message: 'Taken', fields: { email: 'This email is already in use' } } },
      ],
    });
    const user = renderApp('/register');

    await user.type(await screen.findByLabelText('Full name'), 'Asha');
    await user.type(screen.getByLabelText('Work email'), 'asha@example.com');
    await user.type(screen.getByLabelText('Workspace name'), 'Payments');
    await user.type(screen.getByLabelText('Password'), 'correct-horse');
    await user.click(screen.getByRole('button', { name: 'Create account' }));

    expect(await screen.findByText('This email is already in use')).toBeInTheDocument();
    expect(screen.getByLabelText('Work email')).toBeInvalid();
  });

  it('says what is missing before sending a registration', async () => {
    const fetchMock = mockApi({});
    const user = renderApp('/register');

    await user.type(await screen.findByLabelText('Full name'), 'Asha');
    await user.type(screen.getByLabelText('Work email'), 'asha@example.com');
    await user.click(screen.getByRole('button', { name: 'Create account' }));

    expect(screen.getByRole('alert')).toHaveTextContent('Enter a name for your team workspace.');
    expect(screen.getByLabelText('Workspace name')).toHaveFocus();
    expect(fetchMock.mock.calls.map(([url]) => url)).not.toContain('/api/auth/register');
  });

  it.each([
    ['Google', "Google sign-in isn't connected yet. Please use your email and password."],
    ['Okta SSO', "Okta sign-in isn't connected yet. Please use your email and password."],
  ])('explains that "%s" is not available', async (name, message) => {
    mockApi({ 'GET /api/auth/google': [200, { clientId: null }] });
    const user = renderApp('/login');
    await waitFor(() => expect(fetch).toHaveBeenCalled());

    await user.click(await screen.findByRole('button', { name }));

    expect(await screen.findByText(message)).toBeInTheDocument();
  });

  describe('with Google connected', () => {
    // Stands in for Google's script and sign-in window.
    function mockGoogle(answer) {
      vi.spyOn(document.head, 'append').mockImplementation((script) => script.onload());
      const initCodeClient = vi.fn((options) => ({ requestCode: () => answer(options) }));
      vi.stubGlobal('google', { accounts: { oauth2: { initCodeClient } } });
      return initCodeClient;
    }
    const connected = { 'GET /api/auth/google': [200, { clientId: 'client-1' }] };

    async function clickGoogle(replies) {
      mockApi({ ...connected, ...replies });
      const user = renderApp('/login');
      const button = await screen.findByRole('button', { name: 'Google' });
      await waitFor(() => expect(fetch).toHaveBeenCalled());
      await user.click(button);
    }

    it('logs in with the code Google returns', async () => {
      const initCodeClient = mockGoogle(({ callback, state }) => callback({ code: 'one-time-code', state }));
      await clickGoogle({ 'POST /api/auth/google': [200, { token: 'abc', user: asha }] });

      expect(await screen.findByRole('heading', { name: 'Dashboard' })).toBeInTheDocument();
      expect(initCodeClient.mock.calls[0][0]).toMatchObject({ client_id: 'client-1' });
      expect(getToken()).toBe('abc');
    });

    it('shows why the server refused', async () => {
      mockGoogle(({ callback, state }) => callback({ code: 'one-time-code', state }));
      const message = 'This email already has an account. Log in with your password.';
      await clickGoogle({ 'POST /api/auth/google': [409, { error: { code: 'DUPLICATE', message } }] });

      expect(await screen.findByText(message)).toBeInTheDocument();
    });

    it('ignores a reply to a different request', async () => {
      mockGoogle(({ callback }) => callback({ code: 'one-time-code', state: 'someone-else' }));
      await clickGoogle();

      expect(await screen.findByText('Google sign-in failed. Please try again.')).toBeInTheDocument();
    });

    it('lets people close the Google window and try again', async () => {
      mockGoogle(({ error_callback: onError }) => onError({ type: 'popup_closed' }));
      await clickGoogle();

      await waitFor(() => expect(screen.getByRole('button', { name: 'Google' })).toBeEnabled());
      expect(screen.queryByText(/failed/)).not.toBeInTheDocument();
    });
  });

  it('asks for a password reset link and says to check the email', async () => {
    const fetchMock = mockApi({ 'POST /api/auth/forgot-password': [202, {}] });
    const user = renderApp('/login');

    await user.click(await screen.findByRole('link', { name: 'Forgot password?' }));
    await user.type(screen.getByLabelText('Email'), 'asha@example.com');
    await user.click(screen.getByRole('button', { name: 'Send reset link' }));

    expect(await screen.findByRole('heading', { name: 'Check your email' })).toBeInTheDocument();
    expect(screen.getByText('asha@example.com')).toBeInTheDocument();
    expect(JSON.parse(fetchMock.mock.calls.find(([url]) => url.endsWith('forgot-password'))[1].body)).toEqual({ email: 'asha@example.com' });

    await user.click(screen.getByRole('button', { name: 'Use a different email' }));
    expect(screen.getByLabelText('Email')).toHaveValue('');
  });

  it('checks the email before asking for a reset link', async () => {
    const fetchMock = mockApi({});
    const user = renderApp('/forgot-password');

    await user.type(await screen.findByLabelText('Email'), 'asha');
    await user.click(screen.getByRole('button', { name: 'Send reset link' }));

    expect(screen.getByRole('alert')).toHaveTextContent('Enter a valid work email address.');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('never says an email was sent when the API cannot send one', async () => {
    mockApi({ 'POST /api/auth/forgot-password': [
        503,
        { error: { code: 'EMAIL_NOT_CONNECTED', message: "Password reset isn't available yet." } },
      ] });
    const user = renderApp('/forgot-password');

    await user.type(await screen.findByLabelText('Email'), 'asha@example.com');
    await user.click(screen.getByRole('button', { name: 'Send reset link' }));

    expect(await screen.findByText("Password reset isn't available yet.")).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Check your email' })).not.toBeInTheDocument();
  });

  describe('choosing a new password', () => {
    const PATH = 'POST /api/auth/reset-password';

    async function choose(password, repeat = password) {
      const user = renderApp('/reset-password?token=abc123');
      await user.type(await screen.findByLabelText('New password'), password);
      await user.type(screen.getByLabelText('Repeat new password'), repeat);
      await user.click(screen.getByRole('button', { name: 'Save new password' }));
    }

    it('saves it and ends the session in this browser', async () => {
      setToken('old-session');
      const fetchMock = mockApi({ [PATH]: [200, {}], 'GET /api/auth/me': [200, { user: asha }] });
      await choose('battery-staple-9');

      expect(await screen.findByRole('heading', { name: 'Password changed' })).toBeInTheDocument();
      expect(screen.getByRole('link', { name: 'Log in' })).toHaveAttribute('href', '/login');
      const call = fetchMock.mock.calls.find(([url]) => url.endsWith('reset-password'));
      expect(JSON.parse(call[1].body)).toEqual({ token: 'abc123', password: 'battery-staple-9' });
      expect(getToken()).toBeNull();
    });

    it('checks that both passwords match', async () => {
      const fetchMock = mockApi({});
      await choose('battery-staple-9', 'battery-staple-8');

      expect(screen.getByRole('alert')).toHaveTextContent("The passwords don't match.");
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it('offers a new link when this one has expired', async () => {
      mockApi({ [PATH]: [400, { error: { code: 'INVALID_LINK', message: 'Expired' } }] });
      await choose('battery-staple-9');

      expect(await screen.findByRole('link', { name: 'Get a new link' })).toHaveAttribute('href', '/forgot-password');
    });

    it('explains an address without a link in it', async () => {
      renderApp('/reset-password');

      expect(await screen.findByRole('heading', { name: "This link doesn't work" })).toBeInTheDocument();
    });
  });

  it('opens help inside the app', async () => {
    mockApi({});
    const user = renderApp('/login');
    await user.click(await screen.findByRole('link', { name: 'Need help?' }));

    expect(await screen.findByRole('heading', { name: 'Need help?' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ask for a reset link' })).toHaveAttribute('href', '/forgot-password');
  });

  it('restores a saved session', async () => {
    setToken('abc');
    mockApi({ 'GET /api/auth/me': [200, { user: asha }] });
    renderApp('/');

    expect(await screen.findByRole('heading', { name: 'Dashboard' })).toBeInTheDocument();
  });

  it('shows and hides the typed password', async () => {
    const user = renderApp('/login');
    const password = await screen.findByLabelText('Password');

    await user.type(password, 'correct-horse');
    await user.click(screen.getByRole('button', { name: 'Show password' }));
    expect(password).toHaveAttribute('type', 'text');

    await user.click(screen.getByRole('button', { name: 'Hide password' }));
    expect(password).toHaveAttribute('type', 'password');
    expect(password).toHaveValue('correct-horse');
  });

  it('logs out when another tab logs out', async () => {
    setToken('abc');
    mockApi({ 'GET /api/auth/me': [200, { user: asha }] });
    renderApp('/');
    await screen.findByRole('heading', { name: 'Dashboard' });

    localStorage.clear();
    fireEvent(window, new StorageEvent('storage', { key: 'opslog.token', newValue: null }));

    expect(await screen.findByRole('heading', { name: 'Log in' })).toBeInTheDocument();
  });

  it('switches user when another tab logs in as someone else', async () => {
    setToken('abc');
    const replies = { 'GET /api/auth/me': [200, { user: asha }] };
    mockApi(replies);
    renderApp('/');
    await screen.findByText('Asha');

    replies['GET /api/auth/me'] = [200, { user: { ...asha, id: '2', name: 'Vikram' } }];
    setToken('def');
    fireEvent(window, new StorageEvent('storage', { key: 'opslog.token', newValue: 'def' }));

    expect(await screen.findByText('Vikram')).toBeInTheDocument();
    expect(screen.queryByText('Asha')).not.toBeInTheDocument();
  });

  it('returns to login with a message when the session has expired', async () => {
    setToken('old');
    mockApi({ 'GET /api/auth/me': unauthenticated('Please log in to continue') });
    renderApp('/');

    expect(await screen.findByText('Your session has expired. Please log in again.')).toBeInTheDocument();
    expect(getToken()).toBeNull();
  });

  it('keeps the saved session when the server cannot be reached', async () => {
    setToken('abc');
    mockApi({ 'GET /api/auth/me': new TypeError('Failed to fetch') });
    renderApp('/');

    expect(await screen.findByText("Can't reach the server. Please try again.")).toBeInTheDocument();
    expect(getToken()).toBe('abc');
  });

  it('logs out', async () => {
    setToken('abc');
    mockApi({ 'GET /api/auth/me': [200, { user: asha }] });
    const user = renderApp('/');

    await user.click(await screen.findByRole('button', { name: 'Log out' }));

    expect(await screen.findByRole('heading', { name: 'Log in' })).toBeInTheDocument();
    expect(getToken()).toBeNull();
  });
});
