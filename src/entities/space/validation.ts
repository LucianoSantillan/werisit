/**
 * Space validation schemas using Yup
 */

import * as yup from 'yup';

export const createSpaceSchema = yup.object({
  name: yup.string()
    .required('Name is required')
    .min(2, 'Name must be at least 2 characters')
    .max(100, 'Name must be less than 100 characters')
    .trim(),
  image: yup.string()
    .optional(),
  statusImage: yup.string()
    .optional(),
  parentSpaceId: yup.string()
    .optional(),
});

export type CreateSpaceInput = yup.InferType<typeof createSpaceSchema>;
