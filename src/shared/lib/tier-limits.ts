/**
 * Single source of truth for per-tier item/space limits and the pure
 * create/edit permission predicates derived from them.
 *
 * No other module should hardcode these numbers — always call `getLimit`
 * or `evaluateUsage`.
 */

export type LimitedResource = 'items' | 'spaces';
export type WriteIntent = 'create' | 'edit';

export interface TierLimits {
  items: number;
  spaces: number;
}

export interface ResourceUsage {
  count: number;
  limit: number;
  canCreate: boolean;
  canEdit: boolean;
}

export const FREE_TIER_LIMITS: TierLimits = { items: Infinity, spaces: 15 };
export const PAID_TIER_LIMITS: TierLimits = { items: Infinity, spaces: 50 };

/** Resolves the effective limit for a resource given entitlement status. */
export function getLimit(resource: LimitedResource, isEntitled: boolean): number {
  const table = isEntitled ? PAID_TIER_LIMITS : FREE_TIER_LIMITS;
  return table[resource];
}

/** Creation is blocked once the count reaches the limit. */
export function canCreate(count: number, limit: number): boolean {
  return count < limit;
}

/** Editing stays allowed exactly at the limit; only over it is blocked. */
export function canEdit(count: number, limit: number): boolean {
  return count <= limit;
}

/** Composes the effective limit with both permission predicates for a resource. */
export function evaluateUsage(
  resource: LimitedResource,
  isEntitled: boolean,
  count: number
): ResourceUsage {
  const limit = getLimit(resource, isEntitled);
  return {
    count,
    limit,
    canCreate: canCreate(count, limit),
    canEdit: canEdit(count, limit),
  };
}
