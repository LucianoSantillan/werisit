import { getSharedSpaceId, planItemMoves, type MovableItem } from '../moveHelpers';

const items: Record<string, MovableItem> = {
  a: { spaceId: 'kitchen' },
  b: { spaceId: 'kitchen' },
  c: { spaceId: 'garage' },
  d: { spaceId: undefined },
  e: { spaceId: null },
};
const getItem = (id: string) => items[id];

describe('planItemMoves', () => {
  it('returns every item as unchanged when all are already at the target', () => {
    expect(planItemMoves(['a', 'b'], 'kitchen', getItem)).toEqual({ moved: [], unchanged: ['a', 'b'] });
  });

  it('keeps the previous space of each moved item (mixed origins)', () => {
    expect(planItemMoves(['a', 'c', 'd'], 'kitchen', getItem)).toEqual({
      moved: [
        { id: 'c', previousSpaceId: 'garage' },
        { id: 'd', previousSpaceId: null },
      ],
      unchanged: ['a'],
    });
  });

  it('treats undefined and null spaceId as Home', () => {
    expect(planItemMoves(['d', 'e', 'a'], null, getItem)).toEqual({
      moved: [{ id: 'a', previousSpaceId: 'kitchen' }],
      unchanged: ['d', 'e'],
    });
  });

  it('ignores unknown ids', () => {
    expect(planItemMoves(['missing', 'c'], 'kitchen', getItem)).toEqual({
      moved: [{ id: 'c', previousSpaceId: 'garage' }],
      unchanged: [],
    });
  });
});

describe('getSharedSpaceId', () => {
  it('returns the common space', () => {
    expect(getSharedSpaceId(['a', 'b'], getItem)).toBe('kitchen');
  });

  it('returns null when all items are in Home', () => {
    expect(getSharedSpaceId(['d', 'e'], getItem)).toBeNull();
  });

  it('returns undefined when items are in different places', () => {
    expect(getSharedSpaceId(['a', 'c'], getItem)).toBeUndefined();
    expect(getSharedSpaceId(['a', 'd'], getItem)).toBeUndefined();
  });

  it('returns undefined when there are no known items', () => {
    expect(getSharedSpaceId([], getItem)).toBeUndefined();
    expect(getSharedSpaceId(['missing'], getItem)).toBeUndefined();
  });
});
