import { z } from 'zod';
import {
  FEMME_BLOCK_TYPES,
  FEMME_MEDIA_KINDS,
  FEMME_PORTFOLIO_STATUSES,
  SIGNALEMENT_REASONS,
  SIGNALEMENT_STATUSES,
} from '../constants/index.js';
import { LocalizedTextSchema } from './localized.js';

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .or(z.literal(''));

const optionalUrl = z
  .string()
  .trim()
  .max(500)
  .optional()
  .or(z.literal(''))
  .refine(
    (value) => !value || /^https?:\/\/[^\s]+$/i.test(value) || value.startsWith('/api/v1/media/'),
    { message: 'URL invalide (http:// ou https:// attendu).' }
  );

const optionalPhone = z
  .string()
  .trim()
  .max(30)
  .optional()
  .or(z.literal(''))
  .refine((value) => !value || /^[0-9+().\-\s]{6,30}$/.test(value), {
    message: 'Numéro de téléphone invalide.',
  });

const optionalEmail = z
  .string()
  .trim()
  .email()
  .max(160)
  .optional()
  .or(z.literal(''));

export const FemmePortfolioCreateSchema = z.object({
  publicName: z.string().trim().min(2).max(120),
  activityNameJson: LocalizedTextSchema,
  bioJson: LocalizedTextSchema,
  savoirFaireJson: LocalizedTextSchema.optional(),
  categoryId: z.string().trim().min(1),
  quartierId: z.string().trim().min(1).nullable().optional(),
  zoneLabel: optionalText(120),
  contactPhone: optionalPhone,
  contactWhatsapp: optionalPhone,
  contactEmail: optionalEmail,
  contactFacebook: optionalUrl,
  contactInstagram: optionalUrl,
  contactWebsite: optionalUrl,
  showPhone: z.boolean().default(false),
  showWhatsapp: z.boolean().default(false),
  showEmail: z.boolean().default(false),
  showSocial: z.boolean().default(false),
  consentAccepted: z.literal(true, {
    errorMap: () => ({ message: 'Le consentement explicite est obligatoire pour créer la page.' }),
  }),
  consentTextVersion: z.string().trim().max(40).optional(),
});

export const FemmePortfolioUpdateSchema = FemmePortfolioCreateSchema.omit({
  consentAccepted: true,
  consentTextVersion: true,
}).partial();

export const FemmeContactsVisibilitySchema = z.object({
  showPhone: z.boolean().optional(),
  showWhatsapp: z.boolean().optional(),
  showEmail: z.boolean().optional(),
  showSocial: z.boolean().optional(),
});

export const FemmeProductCreateSchema = z.object({
  nameJson: LocalizedTextSchema,
  descriptionJson: LocalizedTextSchema.optional(),
  priceLabel: optionalText(60),
  imageUrl: optionalUrl,
  sortOrder: z.number().int().min(0).max(9999).default(0),
  isActive: z.boolean().default(true),
});

export const FemmeProductUpdateSchema = FemmeProductCreateSchema.partial();

export const FemmeMediaKindEnum = z.enum(FEMME_MEDIA_KINDS);
export const FemmeBlockTypeEnum = z.enum(FEMME_BLOCK_TYPES);
export const FemmePortfolioStatusEnum = z.enum(FEMME_PORTFOLIO_STATUSES);
export const SignalementStatusEnum = z.enum(SIGNALEMENT_STATUSES);
export const SignalementReasonEnum = z.enum(SIGNALEMENT_REASONS);

export const FemmeBlockSchema = z.object({
  type: FemmeBlockTypeEnum,
  contentJson: z.record(z.any()),
  sortOrder: z.number().int().min(0).max(999).default(0),
  isVisible: z.boolean().default(true),
});

export const FemmeBlocksPayloadSchema = z.object({
  blocks: z.array(FemmeBlockSchema).max(30),
});

export const FemmeMediaMetaSchema = z.object({
  kind: FemmeMediaKindEnum.default('GALLERY'),
  altJson: LocalizedTextSchema.optional(),
});

export const FemmeModerateSchema = z.object({
  action: z.enum(['VALIDATE', 'PUBLISH', 'REJECT', 'SUSPEND', 'REPUBLISH', 'FEATURE']),
  reason: z.string().trim().max(1000).optional().or(z.literal('')),
  isFeatured: z.boolean().optional(),
});

export const FemmeReportSchema = z.object({
  reason: SignalementReasonEnum,
  details: z.string().trim().max(2000).optional().or(z.literal('')),
  reporterName: optionalText(120),
  reporterEmail: optionalEmail,
  honeypot: z.string().max(200).optional(),
});

export const FemmeAdminReportUpdateSchema = z.object({
  status: SignalementStatusEnum,
  resolutionNote: z.string().trim().max(1000).optional().or(z.literal('')),
});

export const FemmeCategoryCreateSchema = z.object({
  code: z
    .string()
    .trim()
    .min(2)
    .max(60)
    .regex(/^[A-Z0-9_]+$/, 'Code en majuscules, chiffres et tirets bas uniquement.'),
  nameJson: LocalizedTextSchema,
  descriptionJson: LocalizedTextSchema.optional(),
  icon: optionalText(60),
  isActive: z.boolean().default(true),
  sortOrder: z.number().int().min(0).max(999).default(0),
});

export const FemmeCategoryUpdateSchema = FemmeCategoryCreateSchema.partial();
