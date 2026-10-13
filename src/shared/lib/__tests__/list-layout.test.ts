import AsyncStorage from '@react-native-async-storage/async-storage';
import { getLayoutColumns, isListLayout, listLayout$, setListLayout } from '../list-layout';

jest.mock('../file-logger', () => ({ logger: { error: jest.fn(), info: jest.fn() } }));

describe('list-layout', () => {
  beforeEach(() => {
    listLayout$.set('compact');
    jest.clearAllMocks();
  });

  it('should validate stored values', () => {
    expect(isListLayout('grid')).toBe(true);
    expect(isListLayout('masonry')).toBe(false);
    expect(isListLayout(null)).toBe(false);
  });

  it('should update the observable and persist the choice', () => {
    setListLayout('grid');

    expect(listLayout$.get()).toBe('grid');
    expect(AsyncStorage.setItem).toHaveBeenCalledWith('listLayoutPreference', 'grid');
  });

  it('should use two columns only for the grid layout', () => {
    expect(getLayoutColumns('compact')).toBe(1);
    expect(getLayoutColumns('large')).toBe(1);
    expect(getLayoutColumns('grid')).toBe(2);
  });
});
