import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { StatusActions } from './StatusActions.jsx';

function renderFor(status, onChange = vi.fn()) {
  render(<StatusActions status={status} onChange={onChange} />);
  return { onChange, user: userEvent.setup() };
}

describe('StatusActions', () => {
  it.each([
    ['open', 'Start investigating', 'investigating'],
    ['resolved', 'Close incident', 'closed'],
  ])('offers only the next step when %s', async (status, label, next) => {
    const { onChange, user } = renderFor(status);

    expect(screen.getAllByRole('button')).toHaveLength(1);
    await user.click(screen.getByRole('button', { name: label }));

    expect(onChange).toHaveBeenCalledWith({ status: next });
  });

  it('needs a root cause before resolving', async () => {
    const { onChange, user } = renderFor('investigating');

    await user.click(screen.getByRole('button', { name: 'Resolve incident' }));
    expect(onChange).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText('Root cause'), 'An expired certificate');
    await user.click(screen.getByRole('button', { name: 'Resolve incident' }));
    expect(onChange).toHaveBeenCalledWith({ status: 'resolved', rootCause: 'An expired certificate' });
  });

  it('offers nothing once closed', () => {
    renderFor('closed');
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});
