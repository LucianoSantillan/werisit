import { displayAiActionBalance } from '../aiActionBalance';

describe('displayAiActionBalance', () => {
  it('returns the raw number when a balance exists', () => {
    expect(displayAiActionBalance(17)).toBe(17);
  });

  it('returns 0 as-is, not the fallback', () => {
    expect(displayAiActionBalance(0)).toBe(0);
  });

  it('falls back to 25 when the balance is null', () => {
    expect(displayAiActionBalance(null)).toBe(25);
  });
});
