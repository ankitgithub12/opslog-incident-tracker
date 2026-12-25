import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { setToken } from '../api/client.js';
import { App } from '../App.jsx';
import { mockApi } from '../test/mockApi.js';

const admin = { id: 'u1', name: 'Asha', email: 'asha@example.com', role: 'admin', tourSeenAt: '2026-01-01T00:00:00Z' };

beforeEach(() => setToken('abc'));

describe('Services', () => {
  it('lets an admin add a service', async () => {
    const created = {
      id: 's1',
      name: 'Billing API',
      description: 'Customer billing',
      isActive: true,
    };
    const replies = {
      'GET /api/auth/me': [200, { user: admin }],
      'GET /api/services': [200, { services: [] }],
      'POST /api/services': [201, { service: created }],
    };
    const fetchMock = mockApi(replies);
    render(
      <MemoryRouter initialEntries={['/services']}>
        <App />
      </MemoryRouter>,
    );

    const user = userEvent.setup();
    await user.type(await screen.findByLabelText('Name'), 'Billing API');
    await user.type(screen.getByLabelText('Description'), 'Customer billing');
    replies['GET /api/services'] = [200, { services: [created] }];
    await user.click(screen.getByRole('button', { name: 'Add service' }));

    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/services',
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify({
            name: 'Billing API',
            description: 'Customer billing',
          }),
        }),
      ),
    );
    expect(await screen.findByText('Billing API')).toBeInTheDocument();
    expect(screen.getByText('Customer billing')).toBeInTheDocument();
  });

  it('lets an admin rename a service', async () => {
    const original = {
      id: 's1',
      name: 'Payments API',
      description: 'Payments',
      isActive: true,
    };
    const renamed = { ...original, name: 'Billing API' };
    const replies = {
      'GET /api/auth/me': [200, { user: admin }],
      'GET /api/services': [200, { services: [original] }],
      'PATCH /api/services/s1': [200, { service: renamed }],
    };
    const fetchMock = mockApi(replies);
    render(
      <MemoryRouter initialEntries={['/services']}>
        <App />
      </MemoryRouter>,
    );

    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'Edit Payments API' }));
    const name = within(screen.getByRole('list')).getByLabelText('Name');
    await user.clear(name);
    await user.type(name, 'Billing API');
    replies['GET /api/services'] = [200, { services: [renamed] }];
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/services/s1',
        expect.objectContaining({
          method: 'PATCH',
          body: JSON.stringify({
            name: 'Billing API',
            description: 'Payments',
          }),
        }),
      ),
    );
    expect(await screen.findByText('Billing API')).toBeInTheDocument();
    expect(screen.queryByText('Payments API')).not.toBeInTheDocument();
  });

  it('lets an admin deactivate a service', async () => {
    const payments = {
      id: 's1',
      name: 'Payments API',
      description: '',
      isActive: true,
    };
    const inactive = { ...payments, isActive: false };
    const replies = {
      'GET /api/auth/me': [200, { user: admin }],
      'GET /api/services': [200, { services: [payments] }],
      'PATCH /api/services/s1': [200, { service: inactive }],
    };
    const fetchMock = mockApi(replies);
    render(
      <MemoryRouter initialEntries={['/services']}>
        <App />
      </MemoryRouter>,
    );

    const user = userEvent.setup();
    const button = await screen.findByRole('button', { name: 'Deactivate Payments API' });
    replies['GET /api/services'] = [200, { services: [inactive] }];
    await user.click(button);

    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/services/s1',
        expect.objectContaining({
          method: 'PATCH',
          body: JSON.stringify({ isActive: false }),
        }),
      ),
    );
    expect(await screen.findByText('Inactive')).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: 'Activate Payments API' })).toBeInTheDocument();
  });

  it("shows the server's duplicate-name error", async () => {
    const fetchMock = mockApi({
      'GET /api/auth/me': [200, { user: admin }],
      'GET /api/services': [200, { services: [] }],
      'POST /api/services': [
        409,
        {
          error: {
            code: 'DUPLICATE',
            message: 'That record already exists',
            fields: { name: 'This name is already in use' },
          },
        },
      ],
    });
    render(
      <MemoryRouter initialEntries={['/services']}>
        <App />
      </MemoryRouter>,
    );

    const user = userEvent.setup();
    await user.type(await screen.findByLabelText('Name'), 'Payments API');
    await user.click(screen.getByRole('button', { name: 'Add service' }));

    expect(await screen.findByText('That record already exists')).toBeInTheDocument();
    expect(screen.getByText('This name is already in use')).toBeInTheDocument();
    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/services',
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify({ name: 'Payments API', description: '' }),
        }),
      ),
    );
  });
});
