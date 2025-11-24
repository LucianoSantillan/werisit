/**
 * Space Aggregate - Domain-Driven Design pattern
 * Encapsulates space entity with validation and business logic
 * Spaces can contain items and other spaces (hierarchical structure)
 */

import { ValidationError as YupValidationError } from 'yup';
import { createSpaceSchema } from './validation';
import { generateUUID, isValidUUID } from '../../utils/uuid';

// Import shared validation types from item entity
import type { ValidationError, ValidationResult } from '../item/validation';

export class Space {
  readonly id: string;
  readonly name: string;
  readonly image?: string;
  readonly statusImage?: string;
  readonly parentSpaceId?: string;

  private constructor(
    id: string,
    name: string,
    image?: string,
    statusImage?: string,
    parentSpaceId?: string
  ) {
    this.id = id;
    this.name = name;
    this.image = image;
    this.statusImage = statusImage;
    this.parentSpaceId = parentSpaceId;
  }

  /**
   * Factory method to create a new Space with validation
   * @throws YupValidationError if validation fails
   * @throws Error if generated ID is not a valid UUID v4
   */
  static async create(params: {
    name: string;
    image?: string;
    statusImage?: string;
    parentSpaceId?: string;
  }): Promise<Space> {
    // Validate input using Yup schema
    await createSpaceSchema.validate(params, { abortEarly: false });

    // Generate UUID using platform-specific generator
    const id = generateUUID();

    // Validate UUID format
    if (!isValidUUID(id)) {
      throw new Error(`Invalid UUID v4 format: ${id}`);
    }

    return new Space(
      id,
      params.name,
      params.image,
      params.statusImage,
      params.parentSpaceId
    );
  }

  /**
   * Validate space creation parameters without creating an instance
   */
  static async validate(params: {
    name: string;
    image?: string;
    statusImage?: string;
    parentSpaceId?: string;
  }): Promise<ValidationResult> {
    try {
      await createSpaceSchema.validate(params, { abortEarly: false });
      return { success: true };
    } catch (error) {
      if (error instanceof YupValidationError) {
        const errors: ValidationError[] = error.inner?.map((err) => ({
          field: err.path || 'unknown',
          message: err.message,
        })) || [];

        return {
          success: false,
          errors,
        };
      }

      throw error;
    }
  }

  /**
   * Convert to plain object for storage/serialization
   */
  toJSON() {
    return {
      id: this.id,
      name: this.name,
      image: this.image,
      statusImage: this.statusImage,
      parentSpaceId: this.parentSpaceId,
    };
  }
}
