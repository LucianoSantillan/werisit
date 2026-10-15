import { getSpacePathLabel } from '../breadcrumbHelpers';
import type { StoredSpace } from '../spacesStore';

const space = (id: string, name: string, parentSpaceId?: string): StoredSpace => ({
  id,
  name,
  visibleId: id,
  parentSpaceId,
  createdAt: '2025-01-15T00:00:00.000Z',
});

const spaces: Record<string, StoredSpace> = {
  kitchen: space('kitchen', 'Kitchen'),
  pantry: space('pantry', 'Pantry', 'kitchen'),
  drawer: space('drawer', 'Drawer 2', 'pantry'),
};

describe('getSpacePathLabel', () => {
  it('returns the Home label for null', () => {
    expect(getSpacePathLabel(null, spaces, 'Inicio')).toBe('Inicio');
  });

  it('returns the root-to-leaf path with names only', () => {
    expect(getSpacePathLabel('drawer', spaces, 'Home')).toBe('Kitchen › Pantry › Drawer 2');
  });

  it('returns just the name for a top-level space', () => {
    expect(getSpacePathLabel('kitchen', spaces, 'Home')).toBe('Kitchen');
  });

  it('falls back to the Home label when the space does not exist', () => {
    expect(getSpacePathLabel('gone', spaces, 'Home')).toBe('Home');
  });
});
