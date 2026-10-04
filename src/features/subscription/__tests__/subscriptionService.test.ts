import { doc, getDoc, onSnapshot } from 'firebase/firestore';
import { subscriptionService } from '../subscriptionService';
import { FREE_SUBSCRIPTION } from '../types';

jest.mock('../../../shared/lib/firebase', () => ({
  db: {},
  auth: {},
  storage: {},
}));

jest.mock('firebase/firestore', () => ({
  doc: jest.fn(() => ({ __ref: true })),
  getDoc: jest.fn(),
  onSnapshot: jest.fn(),
}));

const mockGetDoc = getDoc as jest.Mock;
const mockOnSnapshot = onSnapshot as jest.Mock;
const mockDoc = doc as jest.Mock;

describe('subscriptionService.getSubscription', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('maps a full Firestore doc to a Subscription', async () => {
    mockGetDoc.mockResolvedValue({
      exists: () => true,
      data: () => ({
        status: 'active',
        productId: 'premium_monthly',
        expiresAt: '2026-09-01T00:00:00.000Z',
        platform: 'android',
        updatedAt: '2026-08-01T00:00:00.000Z',
        balance: 17,
      }),
    });

    const result = await subscriptionService.getSubscription('uid-1');

    expect(result).toEqual({
      status: 'active',
      productId: 'premium_monthly',
      expiresAt: '2026-09-01T00:00:00.000Z',
      platform: 'android',
      updatedAt: '2026-08-01T00:00:00.000Z',
      aiActionBalance: 17,
    });
    expect(mockDoc).toHaveBeenCalledWith({}, 'users', 'uid-1');
  });

  it('maps a balance of 0 to aiActionBalance 0, not null', async () => {
    mockGetDoc.mockResolvedValue({
      exists: () => true,
      data: () => ({ status: 'active', balance: 0 }),
    });

    const result = await subscriptionService.getSubscription('uid-exhausted');

    expect(result.aiActionBalance).toBe(0);
  });

  it('returns FREE_SUBSCRIPTION when the doc does not exist', async () => {
    mockGetDoc.mockResolvedValue({ exists: () => false, data: () => undefined });

    const result = await subscriptionService.getSubscription('uid-missing');

    expect(result).toEqual(FREE_SUBSCRIPTION);
  });

  it('defaults missing fields instead of leaving them undefined', async () => {
    mockGetDoc.mockResolvedValue({
      exists: () => true,
      data: () => ({ status: 'active' }),
    });

    const result = await subscriptionService.getSubscription('uid-partial');

    expect(result).toEqual({
      status: 'active',
      productId: null,
      expiresAt: null,
      platform: null,
      updatedAt: null,
      aiActionBalance: null,
    });
  });
});

describe('subscriptionService.onSubscriptionChanged', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('calls back with the mapped subscription when the doc exists', () => {
    const callback = jest.fn();
    let capturedOnNext: (snap: unknown) => void = () => {};
    mockOnSnapshot.mockImplementation((_ref, onNext) => {
      capturedOnNext = onNext;
      return jest.fn();
    });

    subscriptionService.onSubscriptionChanged('uid-1', callback);
    capturedOnNext({ exists: () => true, data: () => ({ status: 'active' }) });

    expect(callback).toHaveBeenCalledWith(expect.objectContaining({ status: 'active' }));
  });

  it('calls back with FREE_SUBSCRIPTION when the doc does not exist', () => {
    const callback = jest.fn();
    let capturedOnNext: (snap: unknown) => void = () => {};
    mockOnSnapshot.mockImplementation((_ref, onNext) => {
      capturedOnNext = onNext;
      return jest.fn();
    });

    subscriptionService.onSubscriptionChanged('uid-1', callback);
    capturedOnNext({ exists: () => false, data: () => undefined });

    expect(callback).toHaveBeenCalledWith(FREE_SUBSCRIPTION);
  });

  it('degrades to FREE_SUBSCRIPTION rather than leaving stale state on listener error', () => {
    const callback = jest.fn();
    let capturedOnError: () => void = () => {};
    mockOnSnapshot.mockImplementation((_ref, _onNext, onError) => {
      capturedOnError = onError;
      return jest.fn();
    });

    subscriptionService.onSubscriptionChanged('uid-1', callback);
    capturedOnError();

    expect(callback).toHaveBeenCalledWith(FREE_SUBSCRIPTION);
  });
});
