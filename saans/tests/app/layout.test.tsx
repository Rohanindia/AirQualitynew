import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import RouteError from '@/app/error';
import RootLayout, { metadata, viewport } from '@/app/layout';
import NotFound from '@/app/not-found';
import { Hero } from '@/components/layout/Hero';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { expectNoAxeViolations } from '../helpers/axe';

vi.mock('next/font/google', () => ({
  Geist: () => ({ variable: 'font-sans-var' }),
}));

describe('RootLayout', () => {
  it('renders the document shell with a skip link and landmarks', () => {
    const html = renderToStaticMarkup(
      <RootLayout>
        <p>Child content</p>
      </RootLayout>,
    );
    expect(html).toContain('<html lang="en" class="font-sans-var">');
    expect(html).toContain('href="#main-content"');
    expect(html).toMatch(/<main id="main-content"[^>]*>.*Child content/);
    expect(html).toContain('<header');
    expect(html).toContain('<footer');
  });

  it('exports SEO metadata and theme colours', () => {
    expect(metadata.title).toContain('Saans');
    expect(viewport.colorScheme).toBe('light dark');
  });
});

describe('site chrome', () => {
  it('header, hero and footer are accessible', async () => {
    const { container } = render(
      <>
        <SiteHeader />
        <main>
          <Hero />
        </main>
        <SiteFooter />
      </>,
    );
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Breathe smarter');
    expect(screen.getByRole('link', { name: /saans/i })).toHaveAttribute('href', '/');
    expect(
      screen.getByRole('link', { name: /open-meteo.com \(opens in a new tab\)/i }),
    ).toHaveAttribute('rel', 'noopener noreferrer');
    expect(screen.getByText(/not medical advice/i)).toBeInTheDocument();
    await expectNoAxeViolations(container);
  });
});

describe('RouteError', () => {
  it('shows a generic message, logs the digest and retries', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const reset = vi.fn();
    const error = Object.assign(new Error('secret stack detail'), { digest: 'abc123' });
    render(<RouteError error={error} reset={reset} />);

    expect(screen.getByRole('alert')).toHaveTextContent('Something went wrong');
    expect(screen.queryByText(/secret stack detail/)).not.toBeInTheDocument();
    expect(errorSpy).toHaveBeenCalledWith('[ui] Unhandled error', 'abc123');

    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(reset).toHaveBeenCalled();
  });

  it('logs the error name when there is no digest', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    render(<RouteError error={new TypeError('x')} reset={vi.fn()} />);
    expect(errorSpy).toHaveBeenCalledWith('[ui] Unhandled error', 'TypeError');
  });
});

describe('NotFound', () => {
  it('links back home', () => {
    render(<NotFound />);
    expect(screen.getByRole('heading', { name: '404' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Go home' })).toHaveAttribute('href', '/');
  });
});
