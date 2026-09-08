import {
  FREE_TIER_LIMITS,
  PAID_TIER_LIMITS,
  getLimit,
  canCreate,
  canEdit,
  evaluateUsage,
} from '../tier-limits';

describe('tier-limits', () => {
  describe('limit tables', () => {
    it('free tier is unlimited items / 15 spaces', () => {
      expect(FREE_TIER_LIMITS).toEqual({ items: Infinity, spaces: 15 });
    });

    it('paid tier is unlimited items / 50 spaces', () => {
      expect(PAID_TIER_LIMITS).toEqual({ items: Infinity, spaces: 50 });
    });
  });

  describe('getLimit', () => {
    it('returns Infinity for free-tier items', () => {
      expect(getLimit('items', false)).toBe(Infinity);
    });

    it('returns Infinity for paid-tier items', () => {
      expect(getLimit('items', true)).toBe(Infinity);
    });

    it('returns 15 for free-tier spaces', () => {
      expect(getLimit('spaces', false)).toBe(15);
    });

    it('returns 50 for paid-tier spaces', () => {
      expect(getLimit('spaces', true)).toBe(50);
    });
  });

  describe('canCreate — count < limit', () => {
    it('allows creation one below the limit', () => {
      expect(canCreate(29, 30)).toBe(true);
    });

    it('blocks creation exactly at the limit', () => {
      expect(canCreate(30, 30)).toBe(false);
    });

    it('blocks creation one above the limit', () => {
      expect(canCreate(31, 30)).toBe(false);
    });
  });

  describe('canEdit — count <= limit', () => {
    it('allows editing one below the limit', () => {
      expect(canEdit(29, 30)).toBe(true);
    });

    it('allows editing exactly at the limit', () => {
      expect(canEdit(30, 30)).toBe(true);
    });

    it('blocks editing one above the limit', () => {
      expect(canEdit(31, 30)).toBe(false);
    });
  });

  describe('evaluateUsage — items are unlimited regardless of count or tier', () => {
    it.each([false, true])('never blocks create/edit for items (isEntitled=%s)', (isEntitled) => {
      for (const count of [0, 30, 300, 1_000_000]) {
        const usage = evaluateUsage('items', isEntitled, count);
        expect(usage).toEqual({
          count,
          limit: Infinity,
          canCreate: true,
          canEdit: true,
        });
      }
    });
  });

  describe('evaluateUsage — composition per resource x tier (boundary cases)', () => {
    const cases: Array<{
      resource: 'items' | 'spaces';
      isEntitled: boolean;
      limit: number;
    }> = [
      { resource: 'spaces', isEntitled: false, limit: 15 },
      { resource: 'spaces', isEntitled: true, limit: 50 },
    ];

    for (const { resource, isEntitled, limit } of cases) {
      const tierLabel = isEntitled ? 'paid' : 'free';

      it(`${resource} (${tierLabel}) — one below limit: create+edit allowed`, () => {
        const usage = evaluateUsage(resource, isEntitled, limit - 1);
        expect(usage).toEqual({
          count: limit - 1,
          limit,
          canCreate: true,
          canEdit: true,
        });
      });

      it(`${resource} (${tierLabel}) — at limit: create blocked, edit allowed`, () => {
        const usage = evaluateUsage(resource, isEntitled, limit);
        expect(usage).toEqual({
          count: limit,
          limit,
          canCreate: false,
          canEdit: true,
        });
      });

      it(`${resource} (${tierLabel}) — one above limit: create+edit blocked`, () => {
        const usage = evaluateUsage(resource, isEntitled, limit + 1);
        expect(usage).toEqual({
          count: limit + 1,
          limit,
          canCreate: false,
          canEdit: false,
        });
      });
    }
  });
});
