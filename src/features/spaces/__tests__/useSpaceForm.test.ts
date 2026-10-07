import { renderHook, act } from '@testing-library/react-native';
import { useSpaceForm } from '../useSpaceForm';
import { createAndPersistSpace, updateAndPersistSpace } from '../spacesPersistenceService';
import { Space } from '../../../entities';
import type { StoredSpace } from '../../../entities/space/spacesStore';

jest.mock('../spacesPersistenceService', () => ({
  createAndPersistSpace: jest.fn(),
  updateAndPersistSpace: jest.fn(),
}));

jest.mock('../../../entities', () => ({
  Space: {
    validate: jest.fn(),
  },
}));

jest.mock('../../../shared/hooks/useImagePicker', () => ({
  useImagePicker: jest.fn(() => ({
    imageUrl: '',
    setImageUrl: jest.fn(),
    handlePickImage: jest.fn(),
    clearImage: jest.fn(),
  })),
}));

jest.mock('../../../shared/lib/image-operations', () => ({
  deleteImageFile: jest.fn(() => Promise.resolve()),
}));

jest.mock('../../../shared/lib/error-logging', () => ({
  logFormError: jest.fn(),
}));

jest.mock('../../../shared/lib/file-logger', () => ({
  logger: { info: jest.fn(), error: jest.fn() },
}));

const existingSpace: StoredSpace = {
  id: 'space-1',
  visibleId: '1',
  name: 'Garage',
  createdAt: '2025-01-15T00:00:00.000Z',
};

describe('useSpaceForm — writes are never gated by count', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (Space.validate as jest.Mock).mockResolvedValue({ success: true });
  });

  it('handleSave always proceeds to createAndPersistSpace', async () => {
    (createAndPersistSpace as jest.Mock).mockResolvedValue(existingSpace);
    const { result } = renderHook(() => useSpaceForm({ currentSpaceId: null }));

    act(() => {
      result.current.setName('New space');
    });

    await act(async () => {
      await result.current.handleSave();
    });

    expect(createAndPersistSpace).toHaveBeenCalled();
  });

  it('handleUpdate always proceeds to updateAndPersistSpace', async () => {
    (updateAndPersistSpace as jest.Mock).mockResolvedValue(undefined);
    const { result } = renderHook(() => useSpaceForm({ currentSpaceId: null }));

    act(() => {
      result.current.openEditModal(existingSpace);
    });

    await act(async () => {
      await result.current.handleUpdate();
    });

    expect(updateAndPersistSpace).toHaveBeenCalled();
  });

  it('handleUpdate does nothing when there is no editingSpace', async () => {
    const { result } = renderHook(() => useSpaceForm({ currentSpaceId: null }));

    await act(async () => {
      await result.current.handleUpdate();
    });

    expect(updateAndPersistSpace).not.toHaveBeenCalled();
  });
});
