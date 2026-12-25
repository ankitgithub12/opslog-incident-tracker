import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { getToken, setToken } from './api/client.js';
import { App } from './App.jsx';
import { mockApi } from './test/mockApi.js';

const asha = { id: '1', name: 'Asha', email: 'asha@example.com', role: 'engineer' };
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
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([
    ['Google', "Google sign-in isn't connected yet. Please use your email and password."],
    ['Okta SSO', "Okta sign-in isn't connected yet. Please use your email and password."],
  ])('explains that "%s" is not available', async (name, message) => {
    const user = renderApp('/login');

    await user.click(await screen.findByRole('button', { name }));

    expect(screen.getByText(message)).toBeInTheDocument();
  });

  it('asks for a password reset link and says to check the email', async () => {
    const fetchMock = mockApi({ 'POST /api/auth/forgot-password': [202, {}] });
    const user = renderApp('/login');

    await user.click(await screen.findByRole('link', { name: 'Forgot password?' }));
    await user.type(screen.getByLabelText('Email'), 'asha@example.com');
    await user.click(screen.getByRole('button', { name: 'Send reset link' }));

    expect(await screen.findByRole('heading', { name: 'Check your email' })).toBeInTheDocument();
    expect(screen.getByText('asha@example.com')).toBeInTheDocument();
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ email: 'asha@example.com' });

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
    mockApi({ 'POST /api/auth/forgot-password': [404, { error: { code: 'NOT_FOUND', message: 'Route not found' } }] });
    const user = renderApp('/forgot-password');

    await user.type(await screen.findByLabelText('Email'), 'asha@example.com');
    await user.click(screen.getByRole('button', { name: 'Send reset link' }));

    expect(await screen.findByText("Password reset isn't available yet.")).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Check your email' })).not.toBeInTheDocument();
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
