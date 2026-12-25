import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { setToken } from '../api/client.js';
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

describe('Dashboard', () => {
  it('shows the metrics', async () => {
    openPage('/', {
      'GET /api/dashboard': [
        200,
        {
          openBySeverity: { SEV1: 2, SEV2: 0, SEV3: 1, SEV4: 0 },
          avgResolutionMinutes: 135,
          topServices: [{ serviceId: 's1', name: 'Payments API', count: 7 }],
        },
      ],
    });

    expect(await screen.findByText('2 h 15 min')).toBeInTheDocument();
    expect(screen.getByText('Payments API')).toBeInTheDocument();
  });

  it('totals the unresolved incidents and lists the latest ones', async () => {
    openPage('/', {
      'GET /api/dashboard': [
        200,
        {
          openBySeverity: { SEV1: 2, SEV2: 0, SEV3: 1, SEV4: 0 },
          avgResolutionMinutes: 135,
          topServices: [],
        },
      ],
      'GET /api/incidents?limit=5': page([incident]),
    });

    const unresolved = await screen.findByRole('region', { name: 'Unresolved incidents' });
    expect(within(unresolved).getByText('3', { selector: '.figure' })).toBeInTheDocument();
    expect(await screen.findByRole('link', { name: incident.title })).toHaveAttribute('href', '/incidents/i1');
  });

  it('says so when there is no data yet', async () => {
    openPage('/', {
      'GET /api/dashboard': [
        200,
        {
          openBySeverity: { SEV1: 0, SEV2: 0, SEV3: 0, SEV4: 0 },
          avgResolutionMinutes: null,
          topServices: [],
        },
      ],
    });

    expect(await screen.findByText('No data yet')).toBeInTheDocument();
  });

  it('offers a retry when loading fails', async () => {
    const { user, replies } = openPage('/', { 'GET /api/dashboard': new TypeError('Failed to fetch') });

    const retry = await screen.findByRole('button', { name: 'Try again' });
    replies['GET /api/dashboard'] = [
      200,
      {
        openBySeverity: { SEV1: 0, SEV2: 0, SEV3: 0, SEV4: 0 },
        avgResolutionMinutes: 45,
        topServices: [],
      },
    ];
    await user.click(retry);

    expect(await screen.findByText('45 min')).toBeInTheDocument();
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
