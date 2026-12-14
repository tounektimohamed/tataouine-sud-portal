import { z } from 'zod';
import { PRIORITY_LEVELS, REQUEST_STATUSES, REQUEST_TYPES } from '../constants/index.js';
import { LocalizedTextSchema } from './localized.js';

export const CitizenRequestCreateSchema = z.object({
  type: z.enum(REQUEST_TYPES),
  applicantName: z.string().trim().min(2).max(120),
  applicantPhone: z.string().trim().max(30).optional(),
  applicantEmail: z.string().trim().email().optional().or(z.literal('')),
  cin: z
    .string()
    .trim()
    .regex(/^\d{8}$/, 'Le numéro CIN doit comporter 8 chiffres')
    .optional(),
  subject: z.string().trim().min(3).max(200),
  description: z.string().trim().min(10).max(3000),
  address: z.string().trim().max(250).optional(),
  latitude: z.number().min(30.0).max(37.6).optional(),
  longitude: z.number().min(7.5).max(11.6).optional(),
  attachmentPaths: z.array(z.string()).max(5).optional(),
});

export const TrackRequestQuerySchema = z.object({
  trackingNumber: z
    .string()
    .trim()
    .regex(/^TAT-\d{4}-\d{6}$/, 'Format attendu : TAT-YYYY-NNNNNN'),
  cin: z
    .string()
    .trim()
    .regex(/^\d{8}$/, 'CIN invalide (8 chiffres requis)')
    .optional(),
});

export const UpdateRequestStatusSchema = z.object({
  toStatus: z.enum(REQUEST_STATUSES),
  priority: z.enum(PRIORITY_LEVELS).optional(),
  publicNoteJson: LocalizedTextSchema.optional(),
  internalNote: z.string().max(2000).optional(),
});

export const AssignRequestSchema = z.object({
  agentId: z.string().min(1),
});
