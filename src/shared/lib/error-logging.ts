import * as Sentry from '@sentry/react-native';

/**
 * Error logging utility for consistent Sentry integration
 * Provides type-safe wrappers for logging errors with context
 */

export interface ErrorContext {
  [key: string]: any;
}

export interface ErrorTags {
  feature?: string;
  action?: string;
  screen?: string;
  [key: string]: string | undefined;
}

export interface LogErrorOptions {
  context?: ErrorContext;
  /** Passed to Sentry as extra (arbitrary key-value context) */
  extra?: Record<string, unknown>;
  tags?: ErrorTags;
  level?: Sentry.SeverityLevel;
  fingerprint?: string[];
  /** Full Sentry contexts (e.g. { itemForm: {...} }) - merged with context if both provided */
  contexts?: Record<string, Record<string, unknown>>;
}

/**
 * Single entry point for errors: logs to console.error and Sentry.captureException.
 * Use this instead of calling console.error + Sentry.captureException separately.
 *
 * @param error - The error (Error instance or unknown)
 * @param message - Optional message (defaults to error string)
 * @param options - Optional Sentry context/tags/extra
 */
export function logError(
  error: Error | unknown,
  message?: string,
  options?: LogErrorOptions
): void {
  const msg = message ?? (error instanceof Error ? error.message : String(error));

  // Always log to console for development
  console.error(msg, error);

  // Convert unknown errors to Error objects
  const errorObj = error instanceof Error ? error : new Error(String(error));

  // Build Sentry contexts: optional operation context + any custom contexts
  const operationContext =
    options?.context || message
      ? { operation: { description: msg, ...(options?.context ?? {}) } }
      : undefined;
  const contexts = {
    ...operationContext,
    ...options?.contexts,
  };

  // Capture to Sentry
  Sentry.captureException(errorObj, {
    level: options?.level ?? 'error',
    ...(Object.keys(contexts).length ? { contexts } : undefined),
    extra: options?.extra,
    tags: options?.tags,
    fingerprint: options?.fingerprint,
  });
}

/** Unified logger: use log.error() for both console and Sentry */
export const log = {
  error: logError,
};

/**
 * Log a storage operation error
 */
export function logStorageError(
  error: Error | unknown,
  operation: 'load' | 'save' | 'delete',
  entity: string,
  options?: LogErrorOptions
): void {
  logError(error, `Failed to ${operation} ${entity}`, {
    ...options,
    tags: {
      feature: 'storage',
      action: operation,
      entity,
      ...options?.tags,
    },
  });
}

/**
 * Log an image operation error
 */
export function logImageError(
  error: Error | unknown,
  operation: 'compress' | 'delete' | 'convert' | 'pick',
  options?: LogErrorOptions
): void {
  logError(error, `Failed to ${operation} image`, {
    ...options,
    tags: {
      feature: 'image',
      action: operation,
      ...options?.tags,
    },
  });
}

/**
 * Log a notification operation error
 */
export function logNotificationError(
  error: Error | unknown,
  operation: 'schedule' | 'cancel' | 'permission' | 'trigger',
  options?: LogErrorOptions
): void {
  logError(error, `Failed to ${operation} notification`, {
    ...options,
    tags: {
      feature: 'notifications',
      action: operation,
      ...options?.tags,
    },
  });
}

/**
 * Log an AI/OpenAI operation error
 */
export function logAIError(
  error: Error | unknown,
  operation: 'analyze' | 'convert' | 'parse',
  options?: LogErrorOptions
): void {
  logError(error, `AI ${operation} failed`, {
    ...options,
    tags: {
      feature: 'ai',
      action: operation,
      ...options?.tags,
    },
  });
}

/**
 * Log a form operation error
 */
export function logFormError(
  error: Error | unknown,
  operation: 'create' | 'update' | 'delete' | 'validate',
  entity: string,
  options?: LogErrorOptions
): void {
  logError(error, `Failed to ${operation} ${entity}`, {
    ...options,
    tags: {
      feature: 'form',
      action: operation,
      entity,
      ...options?.tags,
    },
  });
}

/**
 * Log image information (dimensions and size) to Sentry
 * Useful for monitoring if images are too large
 * Does NOT send the actual image data, only metadata
 */
export function logImageInfo(
  operation: 'compressed' | 'original',
  imageInfo: {
    width: number;
    height: number;
    sizeKB?: number;
    uri?: string;
  }
): void {
  Sentry.captureMessage(`Image ${operation}`, {
    level: 'info',
    contexts: {
      image: {
        width: imageInfo.width,
        height: imageInfo.height,
        sizeKB: imageInfo.sizeKB,
        // Don't send actual URI to avoid sending image data
        hasUri: !!imageInfo.uri,
      },
    },
    tags: {
      feature: 'image',
      operation,
    },
  });
}

