import { Alert } from 'react-native';
import { render, screen, fireEvent } from '@testing-library/react-native';
import { BulkMoveItemsModal } from '../BulkMoveItemsModal';

const mockItems: Record<string, { name?: string; spaceId?: string }> = {};
const mockSpaces: Record<string, unknown> = {};
const mockUpdateItem = jest.fn();
const mockShowAlert = jest.fn();

jest.mock('../../../shared/contexts/AlertContext', () => ({
  useAlert: () => ({ showAlert: mockShowAlert }),
}));

jest.mock('../../../entities/item/itemsStore', () => ({
  itemsStoreHelpers: {
    getItem: (id: string) => mockItems[id],
    updateItem: (...args: unknown[]) => mockUpdateItem(...args),
  },
}));

jest.mock('../../../entities/space/spacesStore', () => ({
  spacesStore$: { spaces: { get: () => mockSpaces } },
}));

const space = (id: string, name: string) => ({
  id,
  name,
  visibleId: id.toUpperCase(),
  createdAt: '2025-01-15T00:00:00.000Z',
});

describe('BulkMoveItemsModal', () => {
  let alertSpy: jest.SpyInstance;

  beforeEach(() => {
    jest.clearAllMocks();
    alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    Object.keys(mockItems).forEach(k => delete mockItems[k]);
    Object.keys(mockSpaces).forEach(k => delete mockSpaces[k]);
    mockSpaces.kitchen = space('kitchen', 'Kitchen');
    mockSpaces.garage = space('garage', 'Garage');
  });

  afterEach(() => alertSpy.mockRestore());

  it('warns and writes nothing when every item is already at the target', () => {
    mockItems.a = { spaceId: 'kitchen' };
    mockItems.b = { spaceId: 'kitchen' };
    render(<BulkMoveItemsModal itemIds={['a', 'b']} />);

    fireEvent.press(screen.getByText('Kitchen'));

    expect(alertSpy).toHaveBeenCalledWith('Already There', 'These objects are already in this location.');
    expect(mockUpdateItem).not.toHaveBeenCalled();
    // Modal stays open
    expect(screen.getByText('Garage')).toBeTruthy();
  });

  it('does not show the undo snackbar when nothing moved', () => {
    mockItems.a = { spaceId: 'kitchen' };
    render(<BulkMoveItemsModal itemIds={['a']} />);

    fireEvent.press(screen.getByText('Kitchen'));

    expect(mockShowAlert).not.toHaveBeenCalled();
  });

  it('announces the destination and undo restores each item to its own previous space', () => {
    mockItems.a = { spaceId: 'kitchen' };
    mockItems.b = { spaceId: 'garage' };
    mockItems.c = {};
    render(<BulkMoveItemsModal itemIds={['a', 'b', 'c']} />);

    fireEvent.press(screen.getByText('Kitchen'));

    expect(alertSpy).not.toHaveBeenCalled();
    expect(mockShowAlert).toHaveBeenCalledTimes(1);
    const config = mockShowAlert.mock.calls[0][0];
    expect(config.message).toBe('2 objects moved to Kitchen');
    expect(config.actionText).toBe('Undo');
    expect(config.duration).toBe(6000);

    mockUpdateItem.mockClear();
    config.onAction();
    expect(mockUpdateItem).toHaveBeenCalledTimes(2);
    expect(mockUpdateItem).toHaveBeenCalledWith('b', { spaceId: 'garage' });
    expect(mockUpdateItem).toHaveBeenCalledWith('c', { spaceId: undefined });
  });

  it('names the item when a single one moved', () => {
    mockItems.a = { name: 'Hammer', spaceId: 'garage' };
    render(<BulkMoveItemsModal itemIds={['a']} />);

    fireEvent.press(screen.getByText('Kitchen'));

    expect(mockShowAlert.mock.calls[0][0].message).toBe('Hammer moved to Kitchen');
  });

  it('uses the singular message for one selected item', () => {
    mockItems.a = { spaceId: 'kitchen' };
    render(<BulkMoveItemsModal itemIds={['a']} />);

    fireEvent.press(screen.getByText('Kitchen'));

    expect(alertSpy).toHaveBeenCalledWith('Already There', 'This object is already in this location.');
  });

  it('only updates the items that change space', () => {
    mockItems.a = { spaceId: 'kitchen' };
    mockItems.b = { spaceId: 'garage' };
    mockItems.c = {};
    const onClose = jest.fn();
    render(<BulkMoveItemsModal itemIds={['a', 'b', 'c']} onClose={onClose} />);

    fireEvent.press(screen.getByText('Kitchen'));

    expect(mockUpdateItem).toHaveBeenCalledTimes(2);
    expect(mockUpdateItem).toHaveBeenCalledWith('b', { spaceId: 'kitchen' });
    expect(mockUpdateItem).toHaveBeenCalledWith('c', { spaceId: 'kitchen' });
    expect(onClose).toHaveBeenCalled();
  });

  it('moves items to Home clearing the spaceId', () => {
    mockItems.a = { spaceId: 'kitchen' };
    render(<BulkMoveItemsModal itemIds={['a']} />);

    fireEvent.press(screen.getByText('Home'));

    expect(mockUpdateItem).toHaveBeenCalledWith('a', { spaceId: undefined });
  });

  it('marks a location as current only when all selected items share it', () => {
    mockItems.a = { spaceId: 'kitchen' };
    mockItems.b = { spaceId: 'kitchen' };
    const { rerender } = render(<BulkMoveItemsModal itemIds={['a', 'b']} />);
    expect(screen.getAllByText('Current location')).toHaveLength(1);

    mockItems.b = { spaceId: 'garage' };
    rerender(<BulkMoveItemsModal itemIds={['a', 'b', 'x']} />);
    expect(screen.queryByText('Current location')).toBeNull();
  });
});
