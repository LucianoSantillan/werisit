import { createSpaceSchema } from '../validation';

describe('Space Validation Schema', () => {
  describe('name field', () => {
    it('should reject empty name', async () => {
      const result = await createSpaceSchema.validate({ name: '' }).catch(e => e);
      expect(result.message).toContain('Name is required');
    });

    it('should reject whitespace-only name', async () => {
      const result = await createSpaceSchema.validate({ name: '   ' }).catch(e => e);
      expect(result.message).toContain('Name is required');
    });

    it('should reject single-character name', async () => {
      const result = await createSpaceSchema.validate({ name: 'A' }).catch(e => e);
      expect(result.message).toContain('Name must be at least 2 characters');
    });

    it('should accept two-character name (boundary)', async () => {
      const result = await createSpaceSchema.validate({ name: 'AB' });
      expect(result.name).toBe('AB');
    });

    it('should accept normal-length name', async () => {
      const result = await createSpaceSchema.validate({ name: 'My Living Room' });
      expect(result.name).toBe('My Living Room');
    });

    it('should accept maximum 100-character name', async () => {
      const longName = 'a'.repeat(100);
      const result = await createSpaceSchema.validate({ name: longName });
      expect(result.name).toBe(longName);
    });

    it('should reject name longer than 100 characters', async () => {
      const tooLongName = 'a'.repeat(101);
      const result = await createSpaceSchema.validate({ name: tooLongName }).catch(e => e);
      expect(result.message).toContain('Name must be less than 100 characters');
    });

    it('should trim leading and trailing whitespace', async () => {
      const result = await createSpaceSchema.validate({ name: '  My Space  ' });
      expect(result.name).toBe('My Space');
    });

    it('should preserve internal whitespace', async () => {
      const result = await createSpaceSchema.validate({ name: 'My   Space' });
      expect(result.name).toBe('My   Space');
    });
  });
});
