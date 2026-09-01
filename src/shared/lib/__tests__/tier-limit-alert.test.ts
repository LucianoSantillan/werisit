import { Alert } from 'react-native';
import type { TFunction } from 'i18next';
import { showTierLimitAlert } from '../tier-limit-alert';

describe('showTierLimitAlert', () => {
  let onUpgrade: jest.Mock;
  let t: TFunction;

  beforeEach(() => {
    jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    onUpgrade = jest.fn();
    t = jest.fn((key: string, options?: object) =>
      options ? `${key}:${JSON.stringify(options)}` : key
    ) as unknown as TFunction;
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('resolves the items create-blocked key with the limit interpolated', () => {
    showTierLimitAlert({ resource: 'items', intent: 'create', limit: 30, t, onUpgrade });

    expect(t).toHaveBeenCalledWith('tierLimits.itemsCreateBlocked', { limit: 30 });
    expect(Alert.alert).toHaveBeenCalledWith(
      'tierLimits.title',
      'tierLimits.itemsCreateBlocked:{"limit":30}',
      expect.any(Array)
    );
  });

  it('resolves the spaces edit-blocked key with the limit interpolated', () => {
    showTierLimitAlert({ resource: 'spaces', intent: 'edit', limit: 15, t, onUpgrade });

    expect(t).toHaveBeenCalledWith('tierLimits.spacesEditBlocked', { limit: 15 });
    expect(Alert.alert).toHaveBeenCalledWith(
      'tierLimits.title',
      'tierLimits.spacesEditBlocked:{"limit":15}',
      expect.any(Array)
    );
  });

  it('renders a cancel-style first button and an upgrade second button that calls onUpgrade', () => {
    showTierLimitAlert({ resource: 'items', intent: 'create', limit: 30, t, onUpgrade });

    const buttons = (Alert.alert as jest.Mock).mock.calls[0][2];
    expect(buttons).toHaveLength(2);
    expect(buttons[0]).toMatchObject({ text: 'common.cancel', style: 'cancel' });
    expect(buttons[1].text).toBe('tierLimits.upgrade');

    expect(onUpgrade).not.toHaveBeenCalled();
    buttons[1].onPress();
    expect(onUpgrade).toHaveBeenCalledTimes(1);
  });
});
