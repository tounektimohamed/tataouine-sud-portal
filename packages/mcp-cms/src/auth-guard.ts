import { prisma, ActorSource } from '@tataouine/db';

export function redactCitizenPii<T extends Record<string, any>>(record: T): Omit<T, 'cinHash' | 'applicantPhone' | 'applicantEmail'> {
  const { cinHash: _c, applicantPhone: _p, applicantEmail: _e, ...safe } = record;
  return safe;
}

export async function logMcpAudit(params: {
  action: string;
  entityType: string;
  entityId: string;
  beforeJson?: unknown;
  afterJson?: unknown;
}) {
  await prisma.auditLog.create({
    data: {
      source: ActorSource.AI_MCP,
      action: params.action,
      entityType: params.entityType,
      entityId: params.entityId,
      beforeJson: (params.beforeJson ?? undefined) as any,
      afterJson: (params.afterJson ?? undefined) as any,
    },
  });
}

export function verifyMcpToken(headerValue: string | string[] | undefined): boolean {
  const expected = process.env.MCP_SERVICE_TOKEN || 'tataouine-dev-mcp-token-change-in-production';
  const token = Array.isArray(headerValue) ? headerValue[0] : headerValue;
  return Boolean(token && token === expected);
}
