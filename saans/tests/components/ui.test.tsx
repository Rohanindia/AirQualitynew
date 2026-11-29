import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { Card, StepCard } from '@/components/ui/Card';
import { Disclosure } from '@/components/ui/Disclosure';
import { Emoji } from '@/components/ui/Emoji';
import { ErrorAlert } from '@/components/ui/ErrorAlert';
import { EstimateBadge } from '@/components/ui/EstimateBadge';
import { LoadingStatus, Spinner } from '@/components/ui/Spinner';
import { expectNoAxeViolations } from '../helpers/axe';

describe('UI primitives', () => {
  it('Spinner is decorative and accepts a size class', () => {
    const { container } = render(<Spinner className="h-2 w-2" />);
    const svg = container.querySelector('svg');
    expect(svg).toHaveAttribute('aria-hidden', 'true');
    expect(svg).toHaveClass('animate-spin', 'h-2');
  });

  it('LoadingStatus is a polite status message', () => {
    render(<LoadingStatus label="Loading…" />);
    expect(screen.getByRole('status')).toHaveTextContent('Loading…');
  });

  it('ErrorAlert is announced as an alert', () => {
    render(<ErrorAlert message="Boom" />);
    expect(screen.getByRole('alert')).toHaveTextContent('Boom');
  });

  it('Emoji is hidden from assistive technology', () => {
    const { container } = render(<Emoji symbol="🌅" />);
    expect(container.firstChild).toHaveAttribute('aria-hidden', 'true');
  });

  it('Card is a labelled region', () => {
    render(
      <Card labelledBy="t" className="extra">
        <h2 id="t">Title</h2>
      </Card>,
    );
    expect(screen.getByRole('region', { name: 'Title' })).toHaveClass('extra');
  });

  it('StepCard announces the step number and optional description', async () => {
    const { container, rerender } = render(
      <StepCard step={2} title="Household" description="Optional">
        <p>Body</p>
      </StepCard>,
    );
    expect(screen.getByRole('heading', { name: 'Step 2: Household' })).toBeInTheDocument();
    expect(screen.getByText('Optional')).toBeInTheDocument();
    await expectNoAxeViolations(container);

    rerender(
      <StepCard step={1} title="Location">
        <p>Body</p>
      </StepCard>,
    );
    expect(screen.queryByText('Optional')).not.toBeInTheDocument();
  });

  it('EstimateBadge labels estimates', () => {
    render(<EstimateBadge />);
    expect(screen.getByText('Estimate')).toBeInTheDocument();
  });

  it('Disclosure is a native details/summary toggle', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <Disclosure summary="More">
        <p>Hidden detail</p>
      </Disclosure>,
    );
    const details = container.querySelector('details');
    expect(details).not.toHaveAttribute('open');
    await user.click(screen.getByText('More'));
    expect(details).toHaveAttribute('open');
    await expectNoAxeViolations(container);
  });
});
