import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import ShareButton from '@/components/plan/ShareButton';
import { makePlan } from '../helpers/fixtures';

function setup(nav: Partial<Navigator>) {
  const user = userEvent.setup();
  vi.stubGlobal('navigator', { ...navigator, ...nav });
  render(<ShareButton plan={makePlan()} locationName="Delhi" aqi={180} />);
  return user;
}

describe('ShareButton', () => {
  it('copies the plan and confirms', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    const user = setup({ clipboard: { writeText } as unknown as Clipboard, share: undefined });
    await user.click(screen.getByRole('button', { name: 'Copy plain-text summary' }));
    expect(writeText).toHaveBeenCalledWith(
      expect.stringContaining('Saans Air Quality Plan for Delhi'),
    );
    expect(screen.getByRole('button', { name: 'Copied!' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Plan copied to clipboard.');
    expect(screen.queryByRole('button', { name: /share with family/i })).not.toBeInTheDocument();
  });

  it('reports clipboard failures', async () => {
    const writeText = vi.fn().mockRejectedValue(new Error('denied'));
    const user = setup({ clipboard: { writeText } as unknown as Clipboard });
    await user.click(screen.getByRole('button', { name: 'Copy plain-text summary' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not copy');
  });

  it('uses the native share sheet when available', async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    const user = setup({ share });
    await user.click(screen.getByRole('button', { name: /share with family/i }));
    expect(share).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Saans Air Quality Plan — Delhi' }),
    );
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('stays quiet when the user cancels sharing', async () => {
    const share = vi.fn().mockRejectedValue(new DOMException('cancelled', 'AbortError'));
    const user = setup({ share });
    await user.click(screen.getByRole('button', { name: /share with family/i }));
    await waitFor(() => expect(share).toHaveBeenCalled());
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('reports other share failures', async () => {
    const share = vi.fn().mockRejectedValue(new Error('nope'));
    const user = setup({ share });
    await user.click(screen.getByRole('button', { name: /share with family/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not share');
  });
});
