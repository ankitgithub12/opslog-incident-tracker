import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { getToken, setToken } from '../api/client.js';
import { App } from '../App.jsx';
import { mockApi } from '../test/mockApi.js';

const asha = { id: 'u1', name: 'Asha', email: 'asha@example.com', role: 'engineer' };
const payments = { id: 's1', name: 'Payments API', description: '', isActive: true };
const legacy = { id: 's2', name: 'Legacy app', description: '', isActive: false };
const incident = {
  id: 'i1',
  title: 'Checkout is failing',
  description: 'Customers see an error when they pay.',
  severity: 'SEV1',
  status: 'open',
  service: payments,
  reportedBy: { id: 'u1', name: 'Asha' },
  assignee: null,
  rootCause: null,
  resolvedAt: null,
  createdAt: '2026-01-01T10:00:00Z',
  timeline: [{ id: 't1', type: 'created', actor: { id: 'u1', name: 'Asha' }, at: '2026-01-01T10:00:00Z' }],
};
const page = (items, extra) => [200, { items, page: 1, limit: 10, total: items.length, totalPages: 1, ...extra }];

const shared = {
  'GET /api/auth/me': [200, { user: asha }],
  'GET /api/users': [200, { users: [asha] }],
  'GET /api/services': [200, { services: [payments, legacy] }],
};

function openPage(path, replies) {
  const all = { ...shared, ...replies };
  const fetchMock = mockApi(all);
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
  return { user: userEvent.setup(), replies: all, urls: () => fetchMock.mock.calls.map(([url]) => url) };
}

beforeEach(() => setToken('abc'));

const dashboard = (changes) => [
  200,
  {
    unresolved: { total: 0, bySeverity: { SEV1: 0, SEV2: 0, SEV3: 0, SEV4: 0 }, services: 0, assigned: 0 },
    fixes: { averageMinutes: null, previousAverageMinutes: null, trend: [], resolvedTimes: [] },
    topServices: [],
    latest: [],
    reviews: [],
    ...changes,
  },
];

describe('Dashboard', () => {
  it('shows what is unresolved and how fast incidents are fixed', async () => {
    openPage('/', {
      'GET /api/dashboard?days=7': dashboard({
        unresolved: { total: 3, bySeverity: { SEV1: 2, SEV2: 0, SEV3: 1, SEV4: 0 }, services: 2, assigned: 1 },
        fixes: {
          averageMinutes: 82,
          previousAverageMinutes: 100,
          trend: [90, 74],
          resolvedTimes: [new Date().toISOString()],
        },
        topServices: [{ serviceId: 's1', name: 'Payments API', count: 7 }],
        latest: [incident],
      }),
    });

    const unresolved = await screen.findByRole('region', { name: 'Unresolved incidents' });
    expect(within(unresolved).getByText('3', { selector: '.figure' })).toBeInTheDocument();
    expect(within(unresolved).getByText('1 assigned · 2 triaging')).toBeInTheDocument();
    expect(screen.getByText('2 SEV1 active')).toBeInTheDocument();
    expect(screen.getByText('1 h 22 min')).toBeInTheDocument();
    expect(screen.getByText('18% faster')).toBeInTheDocument();
    expect(screen.getByText('1 resolved')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Payments API' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: incident.title })).toHaveAttribute('href', '/incidents/i1');
  });

  it('changes the period', async () => {
    const { user } = openPage('/', {
      'GET /api/dashboard?days=7': dashboard(),
      'GET /api/dashboard?days=30': dashboard({ latest: [incident] }),
    });

    expect(await screen.findByText('No incidents were reported in this period.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '30d' }));

    expect(await screen.findByRole('link', { name: incident.title })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '30d' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('says so when there is no data yet', async () => {
    openPage('/', { 'GET /api/dashboard?days=7': dashboard() });

    expect(await screen.findByText('No data yet')).toBeInTheDocument();
    expect(screen.getByText('Nothing is waiting for review.')).toBeInTheDocument();
  });

  it('offers a retry when loading fails', async () => {
    const { user, replies } = openPage('/', { 'GET /api/dashboard?days=7': new TypeError('Failed to fetch') });

    const retry = await screen.findByRole('button', { name: 'Try again' });
    replies['GET /api/dashboard?days=7'] = dashboard();
    await user.click(retry);

    expect(await screen.findByText('No data yet')).toBeInTheDocument();
  });
});

describe('Sidebar', () => {
  it('shows the unresolved count and who is on call', async () => {
    openPage('/team', { 'GET /api/incidents?status=unresolved&limit=1': page([incident], { total: 5 }) });

    expect(await screen.findByRole('link', { name: /^Incidents 5 ?unresolved$/ })).toBeInTheDocument();
    expect(await screen.findByText(/All services · Ends/)).toBeInTheDocument();
  });
});

describe('Notifications', () => {
  const notification = {
    id: 'n1',
    type: 'status_changed',
    status: 'investigating',
    read: false,
    actor: { id: 'u2', name: 'Ravi' },
    incident: { id: 'i1', title: incident.title, severity: 'SEV1' },
    createdAt: '2026-01-01T10:00:00.000Z',
  };
  const unread = (count) => [200, { unread: count }];

  it('shows the unread count, and marks one as read when it is opened', async () => {
    const { user, replies } = openPage('/notifications', {
      'GET /api/notifications/unread-count': unread(1),
      'GET /api/notifications?page=1': page([notification]),
      'PATCH /api/notifications/n1/read': [200, { read: true }],
      'GET /api/incidents/i1': [200, { incident }],
    });

    expect(await screen.findByRole('link', { name: 'Notifications, 1 unread' })).toBeInTheDocument();
    expect(await screen.findByText(/Ravi moved this to Investigating/)).toBeInTheDocument();
    replies['GET /api/notifications/unread-count'] = unread(0);
    await user.click(screen.getByRole('link', { name: incident.title }));

    expect(await screen.findByRole('heading', { name: incident.title })).toBeInTheDocument();
    expect(await screen.findByRole('link', { name: 'Notifications' })).toBeInTheDocument();
  });

  it('marks everything shown as read', async () => {
    const { user, replies } = openPage('/notifications', {
      'GET /api/notifications/unread-count': unread(1),
      'GET /api/notifications?page=1': page([notification]),
      'POST /api/notifications/read-all': [200, { read: true }],
    });

    const button = await screen.findByRole('button', { name: 'Mark all as read' });
    replies['GET /api/notifications/unread-count'] = unread(0);
    replies['GET /api/notifications?page=1'] = page([{ ...notification, read: true }]);
    await user.click(button);

    await waitFor(() => expect(button).not.toBeInTheDocument());
    await waitFor(() => expect(screen.queryByText('Unread')).not.toBeInTheDocument());
  });

  it('says when there is nothing to show', async () => {
    openPage('/notifications', {
      'GET /api/notifications/unread-count': unread(0),
      'GET /api/notifications?page=1': page([]),
    });

    expect(await screen.findByText('You have no notifications yet.')).toBeInTheDocument();
  });
});

describe('Team pages', () => {
  it('lists the team', async () => {
    openPage('/team');

    expect(await screen.findByRole('link', { name: 'Unresolved incidents for Asha' })).toHaveAttribute(
      'href',
      '/incidents?status=unresolved&assignee=u1',
    );
  });

  it('lists a week of on-call shifts', async () => {
    openPage('/on-call');

    expect(await screen.findByText('On call now', { selector: '.pill' })).toBeInTheDocument();
    expect(within(screen.getByRole('main')).getAllByText('Asha')).toHaveLength(7);
  });
});

describe('Incident list', () => {
  it('offers a way out of a link with a filter the server rejects', async () => {
    const { user } = openPage('/incidents?status=bogus', {
      'GET /api/incidents?status=bogus': [
        400,
        { error: { code: 'VALIDATION_ERROR', message: 'Please check the highlighted fields' } },
      ],
      'GET /api/incidents': page([incident]),
    });

    await user.click(await screen.findByRole('link', { name: 'Clear filters' }));

    expect(await screen.findByRole('link', { name: 'Checkout is failing' })).toBeInTheDocument();
  });

  it('returns to page 1 when a filter changes', async () => {
    const { user, urls } = openPage('/incidents?page=2', {
      'GET /api/incidents?page=2': page([incident], { page: 2, totalPages: 2, total: 11 }),
      'GET /api/incidents?severity=SEV1': page([incident]),
    });

    await user.selectOptions(await screen.findByLabelText('Severity'), 'SEV1');

    await waitFor(() => expect(urls()).toContain('/api/incidents?severity=SEV1'));
    expect(await screen.findByRole('link', { name: 'Checkout is failing' })).toHaveAttribute(
      'href',
      '/incidents/i1',
    );
  });

  it('explains an empty result', async () => {
    openPage('/incidents?q=zzz', { 'GET /api/incidents?q=zzz': page([], { totalPages: 0 }) });

    expect(await screen.findByText('No incidents match these filters.')).toBeInTheDocument();
  });
});

describe('New incident', () => {
  it('offers only active services and opens the new incident', async () => {
    const { user } = openPage('/incidents/new', {
      'POST /api/incidents': [201, { incident }],
      'GET /api/incidents/i1': [200, { incident }],
    });

    const service = await screen.findByLabelText('Service');
    await within(service).findByRole('option', { name: 'Payments API' });
    expect(within(service).queryByRole('option', { name: 'Legacy app' })).not.toBeInTheDocument();

    await user.type(screen.getByLabelText('Title'), incident.title);
    await user.type(screen.getByLabelText('What is happening?'), incident.description);
    await user.selectOptions(service, 's1');
    await user.click(screen.getByLabelText(/SEV1/));
    await user.click(screen.getByRole('button', { name: 'Report incident' }));

    expect(await screen.findByRole('heading', { name: incident.title })).toBeInTheDocument();
  });
});

describe('Incident detail', () => {
  it('shows a conflict and loads the latest version', async () => {
    const { user, replies } = openPage('/incidents/i1', {
      'GET /api/incidents/i1': [200, { incident }],
      'PATCH /api/incidents/i1/status': [
        409,
        { error: { code: 'CONFLICT', message: 'Someone else just updated this incident.' } },
      ],
    });

    const button = await screen.findByRole('button', { name: 'Start investigating' });
    replies['GET /api/incidents/i1'] = [200, { incident: { ...incident, status: 'investigating' } }];
    await user.click(button);

    expect(await screen.findByText('Someone else just updated this incident.')).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: 'Resolve incident' })).toBeInTheDocument();
  });

  it('keeps the text of a comment when someone else closes the incident first', async () => {
    const { user, replies } = openPage('/incidents/i1', {
      'GET /api/incidents/i1': [200, { incident }],
      'POST /api/incidents/i1/comments': [
        409,
        { error: { code: 'CONFLICT', message: "This incident is closed and can't be changed" } },
      ],
    });

    await user.type(await screen.findByLabelText('Add a comment'), 'Rolled back');
    replies['GET /api/incidents/i1'] = [200, { incident: { ...incident, status: 'closed' } }];
    await user.click(screen.getByRole('button', { name: 'Add comment' }));

    expect(await screen.findByText(/What you typed wasn't saved/)).toBeInTheDocument();
    expect(screen.getByText('Rolled back')).toBeInTheDocument();
  });

  it('keeps a typed root cause when someone else resolves the incident first', async () => {
    const investigating = { ...incident, status: 'investigating' };
    const { user, replies } = openPage('/incidents/i1', {
      'GET /api/incidents/i1': [200, { incident: investigating }],
      'PATCH /api/incidents/i1/status': [
        409,
        { error: { code: 'CONFLICT', message: 'Someone else just updated this incident.' } },
      ],
    });

    await user.type(await screen.findByLabelText('Root cause'), 'A certificate expired');
    replies['GET /api/incidents/i1'] = [200, { incident: { ...investigating, status: 'resolved' } }];
    await user.click(screen.getByRole('button', { name: 'Resolve incident' }));

    expect(await screen.findByRole('button', { name: 'Close incident' })).toBeInTheDocument();
    expect(screen.getByText('A certificate expired')).toBeInTheDocument();
  });

  it('ignores an older reply that arrives after a newer one', async () => {
    const at = (time, changes) => [200, { incident: { ...incident, ...changes, updatedAt: time } }];
    let sendOldReply;
    const { user } = openPage('/incidents/i1', {
      'GET /api/incidents/i1': at('2026-01-01T10:00:00Z'),
      'POST /api/incidents/i1/comments': new Promise((resolve) => {
        sendOldReply = () => resolve(at('2026-01-01T10:01:00Z'));
      }),
      'PATCH /api/incidents/i1/status': at('2026-01-01T10:02:00Z', { status: 'investigating' }),
    });

    const box = await screen.findByLabelText('Add a comment');
    await user.type(box, 'Rolled back');
    await user.click(screen.getByRole('button', { name: 'Add comment' }));
    await user.click(screen.getByRole('button', { name: 'Start investigating' }));
    await screen.findByRole('button', { name: 'Resolve incident' });
    sendOldReply();

    await waitFor(() => expect(box).toHaveValue(''));
    expect(screen.getByRole('button', { name: 'Resolve incident' })).toBeInTheDocument();
  });

  it('adds a comment and clears the box', async () => {
    const commented = {
      ...incident,
      timeline: [
        ...incident.timeline,
        { id: 't2', type: 'comment', actor: asha, message: 'Rolled back', at: '2026-01-01T11:00:00Z' },
      ],
    };
    const { user } = openPage('/incidents/i1', {
      'GET /api/incidents/i1': [200, { incident }],
      'POST /api/incidents/i1/comments': [201, { incident: commented }],
    });

    const box = await screen.findByLabelText('Add a comment');
    await user.type(box, 'Rolled back');
    await user.click(screen.getByRole('button', { name: 'Add comment' }));

    expect(await screen.findByText('Rolled back', { selector: 'p' })).toBeInTheDocument();
    await waitFor(() => expect(box).toHaveValue(''));
  });

  it('is read-only once closed', async () => {
    openPage('/incidents/i1', {
      'GET /api/incidents/i1': [200, { incident: { ...incident, status: 'closed' } }],
    });

    expect(await screen.findByRole('heading', { name: incident.title })).toBeInTheDocument();
    expect(screen.queryByLabelText('Add a comment')).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Assigned to')).not.toBeInTheDocument();
  });
});

describe('Services', () => {
  it('is hidden from engineers', async () => {
    openPage('/services', {});

    expect(await screen.findByText('Only admins can manage services.')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Services' })).not.toBeInTheDocument();
  });
});

describe('Profile', () => {
  const details = (signIn) => [200, { signIn, incidents: { reported: 4, assigned: 2, fixed: 7 } }];
  const withPassword = { 'GET /api/profile': details({ password: true, google: false }) };
  const me = { ...asha, createdAt: '2026-01-01T10:00:00Z', workspace: 'Platform' };
  const openProfile = (replies) => openPage('/profile', { 'GET /api/auth/me': [200, { user: me }], ...replies });

  async function fillPasswords(user, current, next, repeat = next) {
    await user.type(await screen.findByLabelText('Current password'), current);
    await user.type(screen.getByLabelText('New password'), next);
    await user.type(screen.getByLabelText('Repeat new password'), repeat);
    await user.click(screen.getByRole('button', { name: 'Change password' }));
  }

  it('opens from the name in the sidebar', async () => {
    openProfile(withPassword);

    expect(await screen.findByRole('link', { name: 'Asha, your profile' })).toHaveAttribute('href', '/profile');
    const about = screen.getByRole('region', { name: 'About you' });
    expect(within(about).getByText('asha@example.com')).toBeInTheDocument();
    expect(await within(about).findByRole('link', { name: '2 incidents' })).toHaveAttribute(
      'href',
      '/incidents?status=unresolved&assignee=u1',
    );
  });

  it('saves a new name and shows it in the sidebar', async () => {
    const { user } = openProfile({
      ...withPassword,
      'PATCH /api/profile': [200, { user: { ...me, name: 'Asha Rao' } }],
    });
    const name = await screen.findByLabelText('Full name');
    await user.clear(name);
    await user.type(name, 'Asha Rao');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByText('Your details are saved.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Asha Rao, your profile' })).toBeInTheDocument();
  });

  it('changes the password and keeps this tab logged in', async () => {
    const { user } = openProfile({ ...withPassword, 'POST /api/profile/password': [200, { token: 'new-token' }] });
    await fillPasswords(user, 'correct-horse', 'battery-staple-9');

    expect(await screen.findByText('Your password is changed.')).toBeInTheDocument();
    expect(getToken()).toBe('new-token');
    expect(screen.getByLabelText('Current password')).toHaveValue('');
  });

  it('checks that the new passwords match', async () => {
    const { user, urls } = openProfile(withPassword);
    await fillPasswords(user, 'correct-horse', 'battery-staple-9', 'battery-staple-8');

    expect(screen.getByText("The new passwords don't match.")).toBeInTheDocument();
    expect(urls()).not.toContain('/api/profile/password');
  });

  it('says when the current password is wrong, without logging out', async () => {
    const fields = { currentPassword: 'This is not your current password' };
    const { user } = openProfile({
      ...withPassword,
      'POST /api/profile/password': [403, { error: { code: 'WRONG_PASSWORD', message: 'Check', fields } }],
    });
    await fillPasswords(user, 'wrong', 'battery-staple-9');

    expect(await screen.findByText(fields.currentPassword)).toBeInTheDocument();
    expect(getToken()).toBe('abc');
  });

  it('lets Google users ask for a link to add a password', async () => {
    const { user } = openProfile({
      'GET /api/profile': details({ password: false, google: true }),
      'POST /api/auth/forgot-password': [202, {}],
    });
    await user.click(await screen.findByRole('button', { name: 'Email me a link' }));

    expect(await screen.findByText(/Check asha@example.com/)).toBeInTheDocument();
    expect(screen.queryByLabelText('Current password')).not.toBeInTheDocument();
  });
});
