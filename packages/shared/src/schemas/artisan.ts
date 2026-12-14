import { z } from 'zod';
import { CRAFT_CATEGORIES, INQUIRY_TYPES, PORTFOLIO_STATUSES } from '../constants/index.js';
import { LocalizedTextSchema } from './localized.js';

export const CraftCategoryEnum = z.enum(CRAFT_CATEGORIES);
export const PortfolioStatusEnum = z.enum(PORTFOLIO_STATUSES);
export const InquiryTypeEnum = z.enum(INQUIRY_TYPES);

export const ArtisanPortfolioCreateSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(2)
    .max(120)
    .regex(/^[a-z0-9-]+$/)
    .optional(),
  brandNameJson: LocalizedTextSchema,
  ownerName: z.string().trim().min(2).max(120),
  craftCategory: CraftCategoryEnum,
  bioJson: LocalizedTextSchema,
  locality: z.string().trim().max(120).optional().or(z.literal('')),
  phone: z.string().trim().max(30).optional().or(z.literal('')),
  whatsapp: z.string().trim().max(30).optional().or(z.literal('')),
  email: z.string().trim().email().optional().or(z.literal('')),
  websiteOrSocial: z.string().trim().max(250).optional().or(z.literal('')),
  coverImageUrl: z.string().trim().max(500).optional().or(z.literal('')),
  seekingInvestment: z.boolean().default(false),
  investmentGoalTnd: z.number().int().min(0).max(10_000_000).nullable().optional(),
  investmentPitchJson: LocalizedTextSchema.optional().nullable(),
  yearsExperience: z.number().int().min(0).max(80).nullable().optional(),
  status: z.enum(['DRAFT', 'PENDING_REVIEW', 'PUBLISHED']).default('PUBLISHED'),
});

export const ArtisanPortfolioUpdateSchema = ArtisanPortfolioCreateSchema.partial();

export const ArtisanPortfolioModerateSchema = z.object({
  status: PortfolioStatusEnum.optional(),
  isVerifiedByMunicipality: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
});

export const ArtisanProductCreateSchema = z.object({
  titleJson: LocalizedTextSchema,
  descriptionJson: LocalizedTextSchema,
  category: z.string().trim().min(1).max(80).default('ARTISANAT'),
  priceTnd: z.number().min(0).max(1_000_000).nullable().optional(),
  minOrderQty: z.number().int().min(1).max(100_000).nullable().optional(),
  unitLabel: z.string().trim().max(40).optional().or(z.literal('')),
  imageUrl: z.string().trim().max(500).optional().or(z.literal('')),
  galleryJson: z.array(z.string().trim().max(500)).max(8).optional(),
  materialsJson: LocalizedTextSchema.optional().nullable(),
  isAvailable: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
  sortOrder: z.number().int().min(0).max(9999).default(0),
});

export const ArtisanProductUpdateSchema = ArtisanProductCreateSchema.partial();

export const PortfolioInquiryCreateSchema = z.object({
  senderName: z.string().trim().min(2).max(120),
  senderEmail: z.string().trim().email().optional().or(z.literal('')),
  senderPhone: z.string().trim().max(30).optional().or(z.literal('')),
  organization: z.string().trim().max(150).optional().or(z.literal('')),
  inquiryType: InquiryTypeEnum.default('INVESTMENT'),
  proposedAmountTnd: z.number().int().min(0).max(100_000_000).nullable().optional(),
  message: z.string().trim().min(5).max(3000),
});
