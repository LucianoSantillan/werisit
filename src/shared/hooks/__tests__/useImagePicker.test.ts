import { renderHook, act } from '@testing-library/react-native';

jest.mock('../../lib/image-operations', () => ({
  showImagePickerOptions: jest.fn(),
  deleteImageFile: jest.fn(() => Promise.resolve()),
  takePhotoWithCamera: jest.fn(),
  cropImage: jest.fn(),
}));

jest.mock('../../lib/error-logging', () => ({
  logImageError: jest.fn(),
}));

import { useImagePicker } from '../useImagePicker';
import { deleteImageFile, cropImage } from '../../lib/image-operations';

const mockCropImage = cropImage as jest.Mock;
const mockDeleteImageFile = deleteImageFile as jest.Mock;

describe('useImagePicker handleCropImage', () => {
  beforeEach(() => jest.clearAllMocks());

  it('replaces imageUrl with the cropped result and deletes the old file', async () => {
    mockCropImage.mockResolvedValue('cropped-uri.jpg');
    const { result } = renderHook(() => useImagePicker('original-uri.jpg'));

    await act(async () => {
      await result.current.handleCropImage();
    });

    expect(mockCropImage).toHaveBeenCalledWith('original-uri.jpg');
    expect(mockDeleteImageFile).toHaveBeenCalledWith('original-uri.jpg');
    expect(result.current.imageUrl).toBe('cropped-uri.jpg');
  });

  it('keeps the original imageUrl when the crop is cancelled', async () => {
    mockCropImage.mockResolvedValue(null);
    const { result } = renderHook(() => useImagePicker('original-uri.jpg'));

    await act(async () => {
      await result.current.handleCropImage();
    });

    expect(mockDeleteImageFile).not.toHaveBeenCalled();
    expect(result.current.imageUrl).toBe('original-uri.jpg');
  });

  it('is a no-op when there is no current image', async () => {
    const { result } = renderHook(() => useImagePicker());

    await act(async () => {
      await result.current.handleCropImage();
    });

    expect(mockCropImage).not.toHaveBeenCalled();
  });
});
