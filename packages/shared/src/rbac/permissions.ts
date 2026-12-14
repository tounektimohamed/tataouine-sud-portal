import type { RoleCode } from '../constants/index.js';

export type ResourceName =
  | 'pages'
  | 'menus'
  | 'settings'
  | 'news'
  | 'documents'
  | 'council'
  | 'gis'
  | 'permits'
  | 'complaints'
  | 'users'
  | 'audit_logs'
  | 'ai_agents'
  | 'artisan_portfolios'
  | 'femmes_portfolios'
  | 'collecte'
  | 'urgences'
  | 'faq';

export type PermissionAction = 'create' | 'read' | 'update' | 'delete' | 'publish' | 'moderate';

const PERMISSION_MATRIX: Record<RoleCode, Record<ResourceName, PermissionAction[]>> = {
  SUPER_ADMIN: {
    pages: ['create', 'read', 'update', 'delete', 'publish'],
    menus: ['create', 'read', 'update', 'delete'],
    settings: ['create', 'read', 'update', 'delete'],
    news: ['create', 'read', 'update', 'delete', 'publish'],
    documents: ['create', 'read', 'update', 'delete', 'publish'],
    council: ['create', 'read', 'update', 'delete', 'publish'],
    gis: ['create', 'read', 'update', 'delete'],
    permits: ['create', 'read', 'update', 'delete', 'moderate'],
    complaints: ['create', 'read', 'update', 'delete', 'moderate'],
    users: ['create', 'read', 'update', 'delete'],
    audit_logs: ['read'],
    ai_agents: ['create', 'read', 'update'],
    artisan_portfolios: ['create', 'read', 'update', 'delete', 'publish', 'moderate'],
    femmes_portfolios: ['create', 'read', 'update', 'delete', 'publish', 'moderate'],
    collecte: ['create', 'read', 'update', 'delete', 'publish'],
    urgences: ['create', 'read', 'update', 'delete', 'publish'],
    faq: ['create', 'read', 'update', 'delete', 'publish'],
  },
  MUNICIPAL_EDITOR: {
    pages: ['create', 'read', 'update', 'publish'],
    menus: ['read', 'update'],
    settings: ['read'],
    news: ['create', 'read', 'update', 'publish'],
    documents: ['create', 'read', 'update', 'publish'],
    council: ['create', 'read', 'update', 'publish'],
    gis: ['create', 'read', 'update'],
    permits: ['read'],
    complaints: ['read'],
    users: [],
    audit_logs: ['read'],
    ai_agents: ['create', 'read'],
    artisan_portfolios: ['create', 'read', 'update', 'publish', 'moderate'],
    femmes_portfolios: ['create', 'read', 'update', 'delete', 'publish', 'moderate'],
    collecte: ['create', 'read', 'update', 'publish'],
    urgences: ['create', 'read', 'update', 'publish'],
    faq: ['create', 'read', 'update', 'publish'],
  },
  TECHNICAL_AGENT: {
    pages: ['read'],
    menus: ['read'],
    settings: ['read'],
    news: ['read'],
    documents: ['create', 'read'],
    council: ['read'],
    gis: ['create', 'read', 'update', 'delete'],
    permits: ['read', 'update', 'moderate'],
    complaints: ['read', 'update', 'moderate'],
    users: [],
    audit_logs: ['read'],
    ai_agents: ['create', 'read'],
    artisan_portfolios: ['read'],
    femmes_portfolios: ['read'],
    collecte: ['create', 'read', 'update', 'publish'],
    urgences: ['read'],
    faq: ['read'],
  },
  PORTFOLIO_OWNER: {
    pages: ['read'],
    menus: ['read'],
    settings: ['read'],
    news: ['read'],
    documents: ['read'],
    council: ['read'],
    gis: ['read'],
    permits: ['read'],
    complaints: ['create', 'read'],
    users: [],
    audit_logs: [],
    ai_agents: [],
    artisan_portfolios: ['create', 'read', 'update', 'delete'],
    femmes_portfolios: ['create', 'read', 'update', 'delete'],
    collecte: ['read'],
    urgences: ['read'],
    faq: ['read'],
  },
  CITIZEN: {
    pages: ['read'],
    menus: ['read'],
    settings: ['read'],
    news: ['read'],
    documents: ['read'],
    council: ['read'],
    gis: ['read'],
    permits: ['create', 'read'],
    complaints: ['create', 'read'],
    users: [],
    audit_logs: [],
    ai_agents: [],
    artisan_portfolios: ['create', 'read', 'update', 'delete'],
    femmes_portfolios: ['create', 'read', 'update', 'delete'],
    collecte: ['read'],
    urgences: ['read'],
    faq: ['read'],
  },
};

export function hasPermission(
  role: RoleCode | undefined | null,
  resource: ResourceName,
  action: PermissionAction
): boolean {
  if (!role) return false;
  const allowed = PERMISSION_MATRIX[role]?.[resource];
  return Array.isArray(allowed) && allowed.includes(action);
}

export function getRolePermissions(role: RoleCode): Record<ResourceName, PermissionAction[]> {
  return PERMISSION_MATRIX[role];
}
