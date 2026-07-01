/**
 * Item validation schemas using Yup
 */

import * as yup from 'yup';

export const createItemSchema = yup.object({
  name: yup.string()
    .required('Name is required')
    .max(100, 'Name must be less than 100 characters')
    .trim(),
  description: yup.string()
    .max(500, 'Description must be less than 500 characters')
    .trim()
    .optional(),
  images: yup.array()
    .of(yup.string().required())
    .max(10, 'Maximum 10 images allowed')
    .optional(),
  tags: yup.array()
    .of(yup.string().trim().max(30, 'Tag must be less than 30 characters').required())
    .max(20, 'Maximum 20 tags allowed')
    .optional(),
  deletableDate: yup.date()
    .optional()
    .nullable(),
  quantity: yup.number()
    .integer('Quantity must be a whole number')
    .min(0, 'Quantity cannot be negative')
    .default(1),
});

export type CreateItemInput = yup.InferType<typeof createItemSchema>;

export interface ValidationError {
  field: string;
  message: string;
}

export interface ValidationResult {
  success: boolean;
  errors?: ValidationError[];
}
