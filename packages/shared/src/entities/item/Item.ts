/**
 * Item Aggregate - Domain-Driven Design pattern
 * Encapsulates item entity with validation and business logic
 */

import { ValidationError as YupValidationError } from 'yup';
import { createItemSchema, ValidationError, ValidationResult } from './validation';
import { generateUUID, isValidUUID } from '../../utils/uuid';

export class Item {
  readonly id: string;
  readonly name: string;
  readonly description?: string;
  readonly images?: string[];
  readonly tags?: string[];
  readonly deletableDate?: Date;
  readonly quantity: number;

  private constructor(
    id: string,
    name: string,
    description?: string,
    images?: string[],
    tags?: string[],
    deletableDate?: Date,
    quantity: number = 1
  ) {
    this.id = id;
    this.name = name;
    this.description = description;
    this.images = images;
    this.tags = tags;
    this.deletableDate = deletableDate;
    this.quantity = quantity;
  }

  /**
   * Factory method to create a new Item with validation
   * @throws YupValidationError if validation fails
   * @throws Error if generated ID is not a valid UUID v4
   */
  static async create(params: {
    name: string;
    description?: string;
    images?: string[];
    tags?: string[];
    deletableDate?: Date;
    quantity?: number;
  }): Promise<Item> {
    // Validate input using Yup schema
    await createItemSchema.validate(params, { abortEarly: false });

    // Generate UUID using platform-specific generator
    const id = generateUUID();

    // Validate UUID format
    if (!isValidUUID(id)) {
      throw new Error(`Invalid UUID v4 format: ${id}`);
    }

    return new Item(
      id,
      params.name,
      params.description,
      params.images,
      params.tags,
      params.deletableDate,
      params.quantity ?? 1
    );
  }

  /**
   * Validate item creation parameters without creating an instance
   */
  static async validate(params: {
    name: string;
    description?: string;
    images?: string[];
    tags?: string[];
    deletableDate?: Date;
    quantity?: number;
  }): Promise<ValidationResult> {
    try {
      await createItemSchema.validate(params, { abortEarly: false });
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
  toJSON(): {
    id: string;
    name: string;
    description?: string;
    images?: string[];
    tags?: string[];
    deletableDate?: Date;
    quantity: number;
  } {
    return {
      id: this.id,
      name: this.name,
      description: this.description,
      images: this.images,
      tags: this.tags,
      deletableDate: this.deletableDate,
      quantity: this.quantity,
    };
  }
}
