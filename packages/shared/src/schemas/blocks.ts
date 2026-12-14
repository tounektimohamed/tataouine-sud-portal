import { z } from 'zod';
import { BLOCK_TYPES } from '../constants/index.js';
import { LocalizedTextSchema } from './localized.js';

export const BlockTypeEnum = z.enum(BLOCK_TYPES);

export const HeroBannerContentSchema = z.object({
  kicker: LocalizedTextSchema,
  title: LocalizedTextSchema,
  highlightedText: LocalizedTextSchema,
  subtitle: LocalizedTextSchema,
  backgroundImageUrl: z.string().min(1),
  searchPlaceholder: LocalizedTextSchema,
  searchButtonLabel: LocalizedTextSchema,
  ctas: z
    .array(
      z.object({
        label: LocalizedTextSchema,
        href: z.string().min(1),
        variant: z.enum(['primary', 'secondary']).default('primary'),
      })
    )
    .default([]),
  showGeometricFrieze: z.boolean().default(true),
});

export const QuickAccessGridContentSchema = z.object({
  cards: z
    .array(
      z.object({
        id: z.string().min(1),
        title: LocalizedTextSchema,
        href: z.string().min(1),
        icon: z.string().min(1),
        colorHex: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
      })
    )
    .min(1)
    .max(12),
});

export const NewsAgendaSplitContentSchema = z.object({
  newsHeader: LocalizedTextSchema,
  newsViewAllLabel: LocalizedTextSchema,
  newsViewAllHref: z.string().min(1),
  maxNewsItems: z.number().int().min(1).max(6).default(3),
  agendaHeader: LocalizedTextSchema,
  agendaViewAllLabel: LocalizedTextSchema,
  agendaViewAllHref: z.string().min(1),
  maxAgendaItems: z.number().int().min(1).max(4).default(1),
});

export const KpiPresentationContentSchema = z.object({
  title: LocalizedTextSchema,
  description: LocalizedTextSchema,
  ctaLabel: LocalizedTextSchema,
  ctaHref: z.string().min(1),
  kpis: z.array(
    z.object({
      key: z.string().min(1),
      label: LocalizedTextSchema,
      value: z.string().min(1),
      unit: LocalizedTextSchema.optional(),
      icon: z.string().default('BarChart3'),
    })
  ),
});

export const DocsShowcaseContentSchema = z.object({
  title: LocalizedTextSchema,
  subtitle: LocalizedTextSchema.optional(),
  viewAllLabel: LocalizedTextSchema,
  viewAllHref: z.string().min(1),
  categoryCodes: z.array(z.string()).default(['BUDGET', 'PIP', 'PAI', 'PV_GLOBAL']),
});

export const OnlineServicesContentSchema = z.object({
  title: LocalizedTextSchema,
  subtitle: LocalizedTextSchema.optional(),
  helpLabel: LocalizedTextSchema,
  helpHref: z.string().min(1),
  services: z.array(
    z.object({
      title: LocalizedTextSchema,
      subtitle: LocalizedTextSchema,
      href: z.string().min(1),
      icon: z.string().min(1),
    })
  ),
});

export const SpacesMobileBannerContentSchema = z.object({
  spacesTitle: LocalizedTextSchema,
  spaces: z.array(
    z.object({
      title: LocalizedTextSchema,
      description: LocalizedTextSchema,
      href: z.string().min(1),
      icon: z.string().min(1),
    })
  ),
  mobileApp: z.object({
    title: LocalizedTextSchema,
    subtitle: LocalizedTextSchema,
    badgeLabel: LocalizedTextSchema,
    downloadHref: z.string().min(1),
  }),
});

export const RichTextContentSchema = z.object({
  title: LocalizedTextSchema.optional(),
  body: LocalizedTextSchema,
  highlights: z
    .array(
      z.object({
        label: LocalizedTextSchema,
        value: LocalizedTextSchema,
      })
    )
    .optional(),
});

export const DataTableContentSchema = z.object({
  title: LocalizedTextSchema,
  columns: z.array(LocalizedTextSchema),
  rows: z.array(z.array(LocalizedTextSchema)),
});

export const OrgChartContentSchema = z.object({
  title: LocalizedTextSchema,
  nodes: z.array(
    z.object({
      id: z.string(),
      parentId: z.string().nullable(),
      role: LocalizedTextSchema,
      department: LocalizedTextSchema,
      holder: z.string().default('[À_COMPLÉTER_TATAOUINE_SUD]'),
    })
  ),
});

export const GenericBlockContentSchema = z.record(z.any());

export function validateBlockContent(type: string, content: unknown) {
  switch (type) {
    case 'HERO_BANNER':
      return HeroBannerContentSchema.parse(content);
    case 'QUICK_ACCESS_GRID':
      return QuickAccessGridContentSchema.parse(content);
    case 'NEWS_AGENDA_SPLIT':
      return NewsAgendaSplitContentSchema.parse(content);
    case 'KPI_PRESENTATION':
      return KpiPresentationContentSchema.parse(content);
    case 'DOCS_SHOWCASE':
      return DocsShowcaseContentSchema.parse(content);
    case 'ONLINE_SERVICES':
      return OnlineServicesContentSchema.parse(content);
    case 'SPACES_MOBILE_BANNER':
      return SpacesMobileBannerContentSchema.parse(content);
    case 'RICH_TEXT':
      return RichTextContentSchema.parse(content);
    case 'DATA_TABLE':
      return DataTableContentSchema.parse(content);
    case 'ORG_CHART':
      return OrgChartContentSchema.parse(content);
    default:
      return GenericBlockContentSchema.parse(content);
  }
}

export const PageBlockInputSchema = z
  .object({
    type: BlockTypeEnum,
    sectionKey: z.string().min(1).max(80),
    contentJson: z.record(z.any()),
    settingsJson: z.record(z.any()).optional(),
    sortOrder: z.number().int().min(0).default(0),
    isVisible: z.boolean().default(true),
  })
  .superRefine((val, ctx) => {
    try {
      validateBlockContent(val.type, val.contentJson);
    } catch (err) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Payload contentJson invalide pour le bloc ${val.type}: ${err instanceof Error ? err.message : 'Erreur schéma'}`,
        path: ['contentJson'],
      });
    }
  });
