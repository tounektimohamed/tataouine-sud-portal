import type { FastifyReply, FastifyRequest } from 'fastify';
import { PublishStatus } from '@tataouine/db';
import { StrictPublishedLocalizedTextSchema, hasPermission, type ResourceName } from '@tataouine/shared';

export function canManageResource(request: FastifyRequest, resource: ResourceName): boolean {
  return hasPermission(request.user?.role, resource, 'update');
}

export function canPublishResource(request: FastifyRequest, resource: ResourceName): boolean {
  return hasPermission(request.user?.role, resource, 'publish');
}

export function requirePublishResponse(
  request: FastifyRequest,
  reply: FastifyReply,
  resource: ResourceName
): boolean {
  if (!canPublishResource(request, resource)) {
    reply.status(403).send({ error: `Permission de publication manquante (${resource})` });
    return false;
  }
  return true;
}

export function validatePublishLocalized(
  reply: FastifyReply,
  values: Array<{ label: string; value: unknown }>
): boolean {
  for (const entry of values) {
    const parsed = StrictPublishedLocalizedTextSchema.safeParse(entry.value);
    if (!parsed.success) {
      reply.status(400).send({
        error: `Les 3 langues (ar, fr, en) sont requises pour publier : ${entry.label}`,
        details: parsed.error.flatten(),
      });
      return false;
    }
  }
  return true;
}

export function isPrismaUniqueError(error: unknown): boolean {
  return Boolean(
    error && typeof error === 'object' && 'code' in error && (error as { code?: string }).code === 'P2002'
  );
}

export function isPrismaForeignKeyError(error: unknown): boolean {
  return Boolean(
    error && typeof error === 'object' && 'code' in error && (error as { code?: string }).code === 'P2003'
  );
}

export function isPrismaNotFoundError(error: unknown): boolean {
  return Boolean(
    error && typeof error === 'object' && 'code' in error && (error as { code?: string }).code === 'P2025'
  );
}

export function handlePrismaMutationError(reply: FastifyReply, error: unknown, entityLabel: string) {
  if (isPrismaUniqueError(error)) {
    reply.status(409).send({ error: `${entityLabel} : un enregistrement avec ce code ou cette référence existe déjà.` });
    return;
  }
  if (isPrismaForeignKeyError(error)) {
    reply.status(400).send({ error: `${entityLabel} : référence liée introuvable.` });
    return;
  }
  if (isPrismaNotFoundError(error)) {
    reply.status(404).send({ error: `${entityLabel} introuvable.` });
    return;
  }
  throw error;
}

export function normalizedStatusForCreate(status: PublishStatus | undefined): PublishStatus {
  return status ?? PublishStatus.DRAFT;
}
