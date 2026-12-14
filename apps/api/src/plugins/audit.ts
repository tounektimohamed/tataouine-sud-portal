import { prisma, ActorSource, type Role } from '@tataouine/db';

export async function writeAuditLog(params: {
  actorId?: string | null;
  actorRole?: Role | null;
  source?: ActorSource;
  action: string;
  entityType: string;
  entityId: string;
  beforeJson?: unknown;
  afterJson?: unknown;
  ipAddress?: string;
}) {
  await prisma.auditLog.create({
    data: {
      actorId: params.actorId ?? null,
      actorRole: params.actorRole ?? null,
      source: params.source ?? ActorSource.WEB_UI,
      action: params.action,
      entityType: params.entityType,
      entityId: params.entityId,
      beforeJson: (params.beforeJson ?? undefined) as any,
      afterJson: (params.afterJson ?? undefined) as any,
      ipAddress: params.ipAddress,
    },
  });
}
