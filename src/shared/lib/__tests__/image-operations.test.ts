jest.mock('react-native', () => ({
  Alert: { alert: jest.fn() },
}));

jest.mock('expo-image-picker', () => ({
  requestMediaLibraryPermissionsAsync: jest.fn(() => Promise.resolve({ granted: true })),
  requestCameraPermissionsAsync: jest.fn(() => Promise.resolve({ granted: true })),
  launchImageLibraryAsync: jest.fn(),
  launchCameraAsync: jest.fn(),
  MediaTypeOptions: { Images: 'Images' },
}));

jest.mock('expo-image-manipulator', () => ({
  manipulateAsync: jest.fn(() => Promise.resolve({ uri: 'file://mock-document-directory/tmp-manipulated.jpg' })),
  SaveFormat: { JPEG: 'jpeg', PNG: 'png' },
}));

class MockFile {
  uri: string;
  exists = true;
  constructor(...parts: unknown[]) {
    this.uri = parts.map(p => (typeof p === 'string' ? p : (p as { uri: string }).uri)).join('/');
  }
  copy() {}
  delete() {}
}

class MockDirectory {
  uri = 'file://mock-document-directory/images';
  exists = true;
  create() {}
}

jest.mock('expo-file-system', () => ({
  Paths: { document: { uri: 'file://mock-document-directory/' } },
  Directory: MockDirectory,
  File: MockFile,
}));

jest.mock('@bsky.app/expo-image-crop-tool', () => ({
  __esModule: true,
  default: { openCropperAsync: jest.fn() },
}));

jest.mock('../file-logger', () => ({
  logger: {
    error: jest.fn(),
    warn: jest.fn(),
    info: jest.fn(),
  },
}));

jest.mock('../error-logging', () => ({
  logImageError: jest.fn(),
}));

import * as ImagePicker from 'expo-image-picker';
import ExpoImageCropTool from '@bsky.app/expo-image-crop-tool';
import { pickImageFromLibrary, takePhotoWithCamera, cropImage } from '../image-operations';

const mockLaunchLibrary = ImagePicker.launchImageLibraryAsync as jest.Mock;
const mockLaunchCamera = ImagePicker.launchCameraAsync as jest.Mock;
const mockOpenCropperAsync = ExpoImageCropTool.openCropperAsync as jest.Mock;

describe('pickImageFromLibrary', () => {
  beforeEach(() => jest.clearAllMocks());

  it('does not force a crop when opening the library', async () => {
    mockLaunchLibrary.mockResolvedValue({ canceled: false, assets: [{ uri: 'picked.jpg' }] });

    await pickImageFromLibrary();

    const options = mockLaunchLibrary.mock.calls[0][0];
    expect(options.allowsEditing).toBeFalsy();
    expect(options.aspect).toBeUndefined();
  });
});

describe('takePhotoWithCamera', () => {
  beforeEach(() => jest.clearAllMocks());

  it('does not force a crop when taking a photo', async () => {
    mockLaunchCamera.mockResolvedValue({ canceled: false, assets: [{ uri: 'photo.jpg' }] });

    await takePhotoWithCamera();

    const options = mockLaunchCamera.mock.calls[0][0];
    expect(options.allowsEditing).toBeFalsy();
    expect(options.aspect).toBeUndefined();
  });
});

describe('cropImage', () => {
  beforeEach(() => jest.clearAllMocks());

  it('opens the native cropper and compresses the result', async () => {
    mockOpenCropperAsync.mockResolvedValue({ path: 'cropped.jpg', mimeType: 'image/jpeg', size: 1, width: 1, height: 1 });

    const uri = await cropImage('original.jpg');

    expect(mockOpenCropperAsync).toHaveBeenCalledWith(expect.objectContaining({ imageUri: 'original.jpg' }));
    expect(mockOpenCropperAsync.mock.calls[0][0].aspectRatio).toBeUndefined();
    expect(uri).toBeTruthy();
  });

  it('returns null when the user cancels the crop', async () => {
    mockOpenCropperAsync.mockRejectedValue(new Error('User cancelled image selection'));

    const uri = await cropImage('original.jpg');

    expect(uri).toBeNull();
  });
});
