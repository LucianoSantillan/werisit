const mockCallable = jest.fn();
const mockGetCurrentLanguage = jest.fn();

jest.mock('firebase/functions', () => ({
  httpsCallable: () => (...args: unknown[]) => mockCallable(...args),
}));
jest.mock('../../../shared/lib/firebase', () => ({ functions: {} }));
jest.mock('../../../shared/lib/error-logging', () => ({
  logAIError: jest.fn(),
  logImageError: jest.fn(),
}));
jest.mock('../../../shared/lib/file-logger', () => ({
  logger: { info: jest.fn(), error: jest.fn(), warn: jest.fn() },
}));
jest.mock('../../../i18n', () => ({
  getCurrentLanguage: () => mockGetCurrentLanguage(),
}));
jest.mock('expo-image-manipulator', () => ({
  manipulateAsync: jest.fn(() => Promise.resolve({ base64: 'BASE64DATA', width: 10, height: 10 })),
  SaveFormat: { JPEG: 'jpeg' },
}));

import { analyzeImageForItem } from '../analyzeImage';

describe('analyzeImageForItem', () => {
  beforeEach(() => {
    mockCallable.mockReset();
    mockCallable.mockResolvedValue({ data: { name: 'Mug', tags: ['cup'], quantity: 2 } });
  });

  it.each(['en', 'es'] as const)('sends the current app language (%s) to the callable', async (language) => {
    mockGetCurrentLanguage.mockReturnValue(language);

    await analyzeImageForItem('file://img.jpg', 'a mug');

    expect(mockCallable).toHaveBeenCalledWith({
      imageBase64: 'BASE64DATA',
      extraInfo: 'a mug',
      language,
    });
  });

  it('returns the normalized analysis result', async () => {
    mockGetCurrentLanguage.mockReturnValue('en');

    await expect(analyzeImageForItem('file://img.jpg', '')).resolves.toEqual({
      name: 'Mug',
      tags: ['cup'],
      quantity: 2,
    });
  });
});
