import axe from 'axe-core';
import { expect } from 'vitest';

/**
 * Runs axe-core against rendered markup and fails with a readable list of
 * violations. Colour contrast needs real layout, so it is verified in the
 * browser (see README "Accessibility"); `region` is irrelevant for
 * components rendered outside the page landmarks.
 */
export async function expectNoAxeViolations(container: Element): Promise<void> {
  const results = await axe.run(container, {
    rules: { 'color-contrast': { enabled: false }, region: { enabled: false } },
  });
  const violations = results.violations.map(
    v => `${v.id}: ${v.nodes.map(n => n.target.join(' ')).join(' | ')}`,
  );
  expect(violations).toEqual([]);
}
