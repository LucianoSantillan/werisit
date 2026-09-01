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

describe('useSpaceForm — tier limit gates', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (Space.validate as jest.Mock).mockResolvedValue({ success: true });
  });

  describe('handleSave (create)', () => {
    it('does not call createAndPersistSpace when canWrite("create") is false', async () => {
      const canWrite = jest.fn(() => false);
      const { result } = renderHook(() => useSpaceForm({ currentSpaceId: null, canWrite }));

      act(() => {
        result.current.setName('New space');
      });

      await act(async () => {
        await result.current.handleSave();
      });

      expect(canWrite).toHaveBeenCalledWith('create');
      expect(createAndPersistSpace).not.toHaveBeenCalled();
    });

    it('proceeds to createAndPersistSpace when canWrite("create") is true', async () => {
      const canWrite = jest.fn(() => true);
      (createAndPersistSpace as jest.Mock).mockResolvedValue(existingSpace);
      const { result } = renderHook(() => useSpaceForm({ currentSpaceId: null, canWrite }));

      act(() => {
        result.current.setName('New space');
      });

      await act(async () => {
        await result.current.handleSave();
      });

      expect(canWrite).toHaveBeenCalledWith('create');
      expect(createAndPersistSpace).toHaveBeenCalled();
    });
  });

  describe('handleUpdate (edit)', () => {
    it('does not call updateAndPersistSpace when canWrite("edit") is false', async () => {
      const canWrite = jest.fn(() => false);
      const { result } = renderHook(() => useSpaceForm({ currentSpaceId: null, canWrite }));

      act(() => {
        result.current.openEditModal(existingSpace);
      });

      await act(async () => {
        await result.current.handleUpdate();
      });

      expect(canWrite).toHaveBeenCalledWith('edit');
      expect(updateAndPersistSpace).not.toHaveBeenCalled();
    });

    it('proceeds to updateAndPersistSpace when canWrite("edit") is true', async () => {
      const canWrite = jest.fn(() => true);
      (updateAndPersistSpace as jest.Mock).mockResolvedValue(undefined);
      const { result } = renderHook(() => useSpaceForm({ currentSpaceId: null, canWrite }));

      act(() => {
        result.current.openEditModal(existingSpace);
      });

      await act(async () => {
        await result.current.handleUpdate();
      });

      expect(canWrite).toHaveBeenCalledWith('edit');
      expect(updateAndPersistSpace).toHaveBeenCalled();
    });

    it('does not call canWrite when there is no editingSpace (guard runs first)', async () => {
      const canWrite = jest.fn(() => false);
      const { result } = renderHook(() => useSpaceForm({ currentSpaceId: null, canWrite }));

      await act(async () => {
        await result.current.handleUpdate();
      });

      expect(canWrite).not.toHaveBeenCalled();
      expect(updateAndPersistSpace).not.toHaveBeenCalled();
    });
  });
});
