import type { FastifyReply, FastifyRequest } from 'fastify';
import { hasPermission, type PermissionAction, type ResourceName, type RoleCode } from '@tataouine/shared';

export interface AuthJwtPayload {
  sub: string;
  role: RoleCode;
  username: string;
}

declare module '@fastify/jwt' {
  interface FastifyJWT {
    payload: AuthJwtPayload;
    user: AuthJwtPayload;
  }
}

export async function optionalAuth(request: FastifyRequest) {
  try {
    const authHeader = request.headers.authorization;
    const cookieToken = (request.cookies as Record<string, string | undefined>)?.tat_token;
    if (authHeader?.startsWith('Bearer ') || cookieToken) {
      await request.jwtVerify();
    }
  } catch {
    // Visiteur public anonyme
  }
}

export async function requireAuth(request: FastifyRequest, reply: FastifyReply) {
  try {
    await request.jwtVerify();
  } catch {
    return reply.status(401).send({ error: 'Authentification requise' });
  }
}

export function requirePermission(resource: ResourceName, action: PermissionAction) {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      await request.jwtVerify();
    } catch {
      return reply.status(401).send({ error: 'Authentification requise' });
    }
    const role = request.user?.role;
    if (!hasPermission(role, resource, action)) {
      return reply.status(403).send({
        error: `Accès refusé (${role}) : permission '${action}' manquante sur '${resource}'`,
      });
    }
  };
}
