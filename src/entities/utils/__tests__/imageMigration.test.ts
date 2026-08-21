import { migrateItemImages, migrateSpaceImage } from '../imageMigration';

describe('migrateItemImages', () => {
  it('returns undefined when images is undefined', () => {
    expect(migrateItemImages(undefined)).toBeUndefined();
  });

  it('returns undefined when images is an empty array', () => {
    expect(migrateItemImages([])).toBeUndefined();
  });

  it('returns already-migrated ImageRef[] as-is', () => {
    const images = [{ id: 'img-1', localUri: 'file://local/img-1.jpg', downloadUrl: null }];

    expect(migrateItemImages(images)).toBe(images);
  });

  it('wraps old string[] images into ImageRef[] with generated id and null downloadUrl', () => {
    const result = migrateItemImages(['file://local/old-1.jpg', 'file://local/old-2.jpg']);

    expect(result).toEqual([
      { id: 'mocked-uuid', localUri: 'file://local/old-1.jpg', downloadUrl: null },
      { id: 'mocked-uuid', localUri: 'file://local/old-2.jpg', downloadUrl: null },
    ]);
  });

  it('filters out falsy entries from an old string[] array', () => {
    const result = migrateItemImages(['file://local/old-1.jpg', '', undefined as unknown as string]);

    expect(result).toEqual([
      { id: 'mocked-uuid', localUri: 'file://local/old-1.jpg', downloadUrl: null },
    ]);
  });
});

describe('migrateSpaceImage', () => {
  it('returns undefined when image is undefined', () => {
    expect(migrateSpaceImage(undefined)).toBeUndefined();
  });

  it('returns an already-migrated ImageRef as-is', () => {
    const image = { id: 'img-1', localUri: 'file://local/img-1.jpg', downloadUrl: null };

    expect(migrateSpaceImage(image)).toBe(image);
  });

  it('wraps an old bare string image into an ImageRef', () => {
    expect(migrateSpaceImage('file://local/old.jpg')).toEqual({
      id: 'mocked-uuid',
      localUri: 'file://local/old.jpg',
      downloadUrl: null,
    });
  });

  it('returns undefined for an unrecognized image shape', () => {
    expect(migrateSpaceImage(42)).toBeUndefined();
  });
});
