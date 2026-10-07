import React from 'react';
import { Alert } from 'react-native';
import { render, screen, act, userEvent } from '@testing-library/react-native';
import { useLocalSearchParams } from 'expo-router';
import ItemFormScreen from '../item-form';
import { useImagePicker } from '../../src/shared/hooks/useImagePicker';
import { useSubscription } from '../../src/features/subscription';
import { analyzeImageForItem } from '../../src/features/ai-analysis/analyzeImage';

jest.mock('../../src/shared/hooks/useImagePicker', () => ({
  useImagePicker: jest.fn(),
}));

jest.mock('../../src/features/subscription', () => ({
  useSubscription: jest.fn(),
}));

jest.mock('../../src/features/ai-analysis/analyzeImage', () => ({
  analyzeImageForItem: jest.fn(),
}));

jest.mock('../../src/entities/item/itemsStore', () => ({
  itemsStoreHelpers: {
    getItem: jest.fn(),
    getAllItems: jest.fn(() => []),
    addItem: jest.fn(),
    updateItem: jest.fn(),
  },
}));

jest.mock('../../src/entities', () => ({
  Item: {
    validate: jest.fn(() => Promise.resolve({ success: true })),
    create: jest.fn(),
  },
}));

jest.mock('../../src/shared/contexts/AlertContext', () => ({
  useAlert: () => ({ queueAlert: jest.fn() }),
}));

jest.mock('../../src/shared/lib/error-logging', () => ({
  log: { error: jest.fn() },
  logAIError: jest.fn(),
  logImageError: jest.fn(),
}));

const mockAIExtraInfoModal = jest.fn<null, [any]>(() => null);
jest.mock('../../src/widgets/item-form-modal/AIExtraInfoModal', () => ({
  AIExtraInfoModal: (props: any) => {
    mockAIExtraInfoModal(props);
    return null;
  },
}));

const AI_CTA_TEXT = '✨ Fill in details from the photo';
const MOCK_IMAGE_URI = 'file://mock-photo.jpg';

jest.setTimeout(20000);

describe('ItemFormScreen — AI affordance (variant B)', () => {
  beforeEach(() => {
    jest.clearAllMocks();

    (useLocalSearchParams as jest.Mock).mockReturnValue({ mode: 'create' });

    (useImagePicker as jest.Mock).mockReturnValue({
      imageUrl: MOCK_IMAGE_URI,
      setImageUrl: jest.fn(),
      handlePickImage: jest.fn(),
      handleTakePhoto: jest.fn(),
      clearImage: jest.fn(),
    });

    (useSubscription as jest.Mock).mockReturnValue({ isEntitled: true });

    jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  });

  it('analyzes directly for a free (non-subscribed) user too, since AI is gated by balance not entitlement', async () => {
    (useSubscription as jest.Mock).mockReturnValue({ isEntitled: false });
    (analyzeImageForItem as jest.Mock).mockResolvedValue({ name: 'Cordless drill' });
    const user = userEvent.setup();

    render(<ItemFormScreen />);
    await user.press(screen.getByText(AI_CTA_TEXT));

    expect(analyzeImageForItem).toHaveBeenCalledWith(MOCK_IMAGE_URI, '');
  });

  it('shows a buy-actions prompt when the server reports the AI action balance is exhausted', async () => {
    (analyzeImageForItem as jest.Mock).mockRejectedValue({ details: { reason: 'BALANCE_EXHAUSTED' } });
    const user = userEvent.setup();

    render(<ItemFormScreen />);
    await user.press(screen.getByText(AI_CTA_TEXT));

    expect(Alert.alert).toHaveBeenCalledWith(
      'Out of AI actions',
      expect.any(String),
      expect.any(Array)
    );
  });

  it('shows the PRO badge for a free user before any interaction', () => {
    (useSubscription as jest.Mock).mockReturnValue({ isEntitled: false });

    render(<ItemFormScreen />);

    expect(screen.getByText('🔒 PRO')).toBeTruthy();
  });

  it('does not show the PRO badge for an entitled user', () => {
    render(<ItemFormScreen />);

    expect(screen.queryByText('🔒 PRO')).toBeNull();
  });

  it('analyzes directly without opening the context modal when an entitled user taps the CTA', async () => {
    (analyzeImageForItem as jest.Mock).mockResolvedValue({
      name: 'Cordless drill',
      tags: ['tools'],
      quantity: 2,
    });
    const user = userEvent.setup();

    render(<ItemFormScreen />);
    await user.press(screen.getByText(AI_CTA_TEXT));

    expect(analyzeImageForItem).toHaveBeenCalledWith(MOCK_IMAGE_URI, '');
    expect(mockAIExtraInfoModal).toHaveBeenLastCalledWith(
      expect.objectContaining({ visible: false })
    );
  });

  it('marks name, quantity and tags as suggested after a successful analysis, but never the description', async () => {
    (analyzeImageForItem as jest.Mock).mockResolvedValue({
      name: 'Cordless drill',
      tags: ['tools'],
      quantity: 2,
    });
    const user = userEvent.setup();

    render(<ItemFormScreen />);
    await user.press(screen.getByText(AI_CTA_TEXT));

    expect(screen.getByDisplayValue('Cordless drill')).toBeTruthy();
    expect(screen.getByDisplayValue('2')).toBeTruthy();
    expect(screen.getByText('tools')).toBeTruthy();
    expect(screen.getAllByText('✨ suggested')).toHaveLength(3);
  });

  it('restores the values from before the analysis, not an empty form, when Undo is pressed', async () => {
    (analyzeImageForItem as jest.Mock).mockResolvedValue({
      name: 'Cordless drill',
      tags: ['tools'],
      quantity: 2,
    });
    const user = userEvent.setup();

    render(<ItemFormScreen />);
    await user.type(screen.getByPlaceholderText('Enter name'), 'My drill');
    await user.press(screen.getByText(AI_CTA_TEXT));

    expect(screen.getByDisplayValue('Cordless drill')).toBeTruthy();

    await user.press(screen.getByText('↩ Undo'));

    expect(screen.getByDisplayValue('My drill')).toBeTruthy();
    expect(screen.queryAllByText('✨ suggested')).toHaveLength(0);
    expect(screen.queryByText('↩ Undo')).toBeNull();
  });

  it('opens the AIExtraInfoModal when "Add context" is pressed', async () => {
    const user = userEvent.setup();

    render(<ItemFormScreen />);
    await user.press(screen.getByText('Add context'));

    expect(mockAIExtraInfoModal).toHaveBeenLastCalledWith(
      expect.objectContaining({ visible: true })
    );
  });

  it('analyzes with the extra info when the context modal is submitted by an entitled user', async () => {
    (analyzeImageForItem as jest.Mock).mockResolvedValue({ name: 'Cordless drill' });
    const user = userEvent.setup();

    render(<ItemFormScreen />);
    await user.press(screen.getByText('Add context'));

    const { onSubmit } = mockAIExtraInfoModal.mock.calls[mockAIExtraInfoModal.mock.calls.length - 1][0];
    await act(async () => {
      onSubmit('It is a red drill');
    });

    expect(analyzeImageForItem).toHaveBeenCalledWith(MOCK_IMAGE_URI, 'It is a red drill');
  });

  it('analyzes with extra info for a free (non-subscribed) user too via the context modal', async () => {
    (useSubscription as jest.Mock).mockReturnValue({ isEntitled: false });
    (analyzeImageForItem as jest.Mock).mockResolvedValue({ name: 'Cordless drill' });
    const user = userEvent.setup();

    render(<ItemFormScreen />);
    await user.press(screen.getByText('Add context'));

    const { onSubmit } = mockAIExtraInfoModal.mock.calls[mockAIExtraInfoModal.mock.calls.length - 1][0];
    await act(async () => {
      onSubmit('some context');
    });

    expect(analyzeImageForItem).toHaveBeenCalledWith(MOCK_IMAGE_URI, 'some context');
  });
});

describe('ItemFormScreen — saving is never blocked by item count', () => {
  const { itemsStoreHelpers } = jest.requireMock('../../src/entities/item/itemsStore');
  const { Item } = jest.requireMock('../../src/entities');

  beforeEach(() => {
    jest.clearAllMocks();

    (useImagePicker as jest.Mock).mockReturnValue({
      imageUrl: '',
      setImageUrl: jest.fn(),
      handlePickImage: jest.fn(),
      handleTakePhoto: jest.fn(),
      clearImage: jest.fn(),
    });

    (Item.validate as jest.Mock).mockResolvedValue({ success: true });
    (Item.create as jest.Mock).mockResolvedValue({
      toJSON: () => ({ name: 'New item', quantity: 1 }),
    });

    jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  });

  it.each([false, true])('creates an item without any limit alert (isEntitled=%s)', async (isEntitled) => {
    (useLocalSearchParams as jest.Mock).mockReturnValue({ mode: 'create' });
    (useSubscription as jest.Mock).mockReturnValue({ isEntitled });
    const user = userEvent.setup();

    render(<ItemFormScreen />);
    await user.type(screen.getByPlaceholderText('Enter name'), 'New item');
    await user.press(screen.getByText('Save'));

    expect(itemsStoreHelpers.addItem).toHaveBeenCalled();
    expect(Alert.alert).not.toHaveBeenCalled();
  });

  it.each([false, true])('edits an item without any limit alert (isEntitled=%s)', async (isEntitled) => {
    (useLocalSearchParams as jest.Mock).mockReturnValue({ mode: 'edit', itemId: 'item-1' });
    (useSubscription as jest.Mock).mockReturnValue({ isEntitled });
    (itemsStoreHelpers.getItem as jest.Mock).mockReturnValue({
      id: 'item-1',
      name: 'Existing item',
      quantity: 1,
    });
    const user = userEvent.setup();

    render(<ItemFormScreen />);
    await user.press(screen.getByText('Update'));

    expect(itemsStoreHelpers.updateItem).toHaveBeenCalled();
    expect(Alert.alert).not.toHaveBeenCalled();
  });
});
