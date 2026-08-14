import { isEntitled, FREE_SUBSCRIPTION, Subscription } from '../types';

function subscriptionWith(status: Subscription['status']): Subscription {
  return { ...FREE_SUBSCRIPTION, status };
}

describe('isEntitled', () => {
  it('returns true for an active subscription', () => {
    expect(isEntitled(subscriptionWith('active'))).toBe(true);
  });

  it('returns true during the grace period', () => {
    expect(isEntitled(subscriptionWith('grace_period'))).toBe(true);
  });

  it('returns false for a free subscription', () => {
    expect(isEntitled(subscriptionWith('free'))).toBe(false);
  });

  it('returns false for an expired subscription', () => {
    expect(isEntitled(subscriptionWith('expired'))).toBe(false);
  });

  it('returns false for FREE_SUBSCRIPTION', () => {
    expect(isEntitled(FREE_SUBSCRIPTION)).toBe(false);
  });
});
