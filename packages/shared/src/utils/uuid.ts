/**
 * UUID Generator abstraction
 * Provides a platform-agnostic interface for generating UUIDs
 *
 * Each platform should call setUUIDGenerator() with their specific implementation:
 * - Web: Can use the 'uuid' library
 * - Mobile: Can use 'expo-crypto' or React Native specific library
 * - Backend: Can use the 'uuid' library
 */

type UUIDGenerator = () => string;

let uuidGenerator: UUIDGenerator | null = null;

/**
 * Set the platform-specific UUID generator
 * This should be called once at app initialization
 */
export function setUUIDGenerator(generator: UUIDGenerator): void {
  uuidGenerator = generator;
}

/**
 * Generate a UUID v4
 * Throws an error if no platform-specific generator has been configured
 * @throws Error if UUID generator not configured
 */
export function generateUUID(): string {
  if (!uuidGenerator) {
    throw new Error(
      'UUID generator not configured. ' +
      'Call setUUIDGenerator() at app initialization with a cryptographically secure generator. ' +
      'See packages/shared/README.md for setup instructions.'
    );
  }

  return uuidGenerator();
}

/**
 * Validate UUID v4 format
 */
export function isValidUUID(id: string): boolean {
  const UUID_V4_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  return UUID_V4_REGEX.test(id);
}
