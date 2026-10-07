const mockCallable = jest.fn();
const mockGetCurrentLanguage = jest.fn();

jest.mock('firebase/functions', () => ({
  httpsCallable: () => (...args: unknown[]) => mockCallable(...args),
}));
jest.mock('../../../shared/lib/firebase', () => ({ functions: {} }));
jest.mock('../../../shared/lib/error-logging', () => ({ logAIError: jest.fn() }));
jest.mock('../../../shared/lib/file-logger', () => ({
  logger: { info: jest.fn(), error: jest.fn(), warn: jest.fn() },
}));
jest.mock('../../../i18n', () => ({
  getCurrentLanguage: () => mockGetCurrentLanguage(),
}));

import { searchItemsWithAI } from '../aiSearch';

describe('searchItemsWithAI', () => {
  const items = [{ id: 'a', name: 'apple', tags: ['fruit'] }];

  beforeEach(() => {
    mockCallable.mockReset();
    mockCallable.mockResolvedValue({ data: { ids: ['a'], totalTokens: 10 } });
  });

  it.each(['en', 'es'] as const)('sends the current app language (%s) to the callable', async (language) => {
    mockGetCurrentLanguage.mockReturnValue(language);

    await searchItemsWithAI('fruit', items);

    expect(mockCallable).toHaveBeenCalledWith({ query: 'fruit', items, language });
  });

  it('reads the language at call time, not at import time', async () => {
    mockGetCurrentLanguage.mockReturnValue('en');
    await searchItemsWithAI('fruit', items);
    mockGetCurrentLanguage.mockReturnValue('es');
    await searchItemsWithAI('fruta', items);

    expect(mockCallable).toHaveBeenNthCalledWith(1, expect.objectContaining({ language: 'en' }));
    expect(mockCallable).toHaveBeenNthCalledWith(2, expect.objectContaining({ language: 'es' }));
  });

  it('returns the callable result unchanged', async () => {
    mockGetCurrentLanguage.mockReturnValue('en');

    await expect(searchItemsWithAI('fruit', items)).resolves.toEqual({ ids: ['a'], totalTokens: 10 });
  });
});
