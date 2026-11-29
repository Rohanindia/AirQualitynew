import { describe, expect, it } from 'vitest';
import { planToPlainText } from '@/lib/share';
import { makePlan } from '../helpers/fixtures';

describe('planToPlainText', () => {
  it('includes the header, non-empty sections, attribution and disclaimer', () => {
    const text = planToPlainText(makePlan(), 'Delhi', 180);
    expect(text).toContain('Saans Air Quality Plan for Delhi');
    expect(text).toContain('AQI: 180');
    expect(text).toContain('Morning:');
    expect(text).not.toContain('Daytime:');
    expect(text).toContain('• Action h1 [low]');
    expect(text).toContain('Sustainable Alternatives');
    expect(text).toContain('Community Actions');
    expect(text).toContain('Not medical advice.');
  });

  it('omits empty optional sections', () => {
    const text = planToPlainText(
      makePlan({ indoorHacks: [], sustainableAlternatives: [], communityActions: [] }),
      'Delhi',
      50,
    );
    expect(text).not.toContain('Indoor Air Hacks');
    expect(text).not.toContain('Community Actions');
  });
});
