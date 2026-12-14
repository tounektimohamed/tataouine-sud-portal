import crypto from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import { prisma, RequestStatus, RequestType } from '@tataouine/db';
import {
  AssignRequestSchema,
  CitizenRequestCreateSchema,
  TrackRequestQuerySchema,
  UpdateRequestStatusSchema,
} from '@tataouine/shared';
import { optionalAuth, requireAuth, requirePermission } from '../../plugins/auth.js';
import { writeAuditLog } from '../../plugins/audit.js';
import { hmacCin, maskCin } from '../../utils/crypto.js';

async function generateTrackingNumber(): Promise<string> {
  const year = new Date().getFullYear();
  const count = await prisma.citizenRequest.count();
  const seq = String(count + 1 + crypto.randomInt(10, 99)).padStart(6, '0');
  return `TAT-${year}-${seq}`;
}

export async function requestsRoutes(app: FastifyInstance) {
  // Dépôt public ou authentifié (Permis, Raccordement, Plainte, Accès info, Contact)
  app.post('/requests', { preHandler: [optionalAuth] }, async (request, reply) => {
    const parsed = CitizenRequestCreateSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: 'Données invalides', details: parsed.error.flatten() });
    }
    const data = parsed.data;
    const trackingNumber = await generateTrackingNumber();

    const created = await prisma.citizenRequest.create({
      data: {
        trackingNumber,
        type: data.type,
        status: RequestStatus.SUBMITTED,
        ownerUserId: request.user?.sub ?? null,
        applicantName: data.applicantName,
        applicantPhone: data.applicantPhone || null,
        applicantEmail: data.applicantEmail || null,
        cinHash: data.cin ? hmacCin(data.cin) : null,
        cinMasked: data.cin ? maskCin(data.cin) : null,
        subject: data.subject,
        description: data.description,
        address: data.address || null,
        latitude: data.latitude ?? null,
        longitude: data.longitude ?? null,
        attachmentPaths: data.attachmentPaths ?? [],
        steps: {
          create: {
            toStatus: RequestStatus.SUBMITTED,
            actorId: request.user?.sub ?? null,
            publicNoteJson: {
              ar: 'تم تسجيل طلبكم بنجاح وإسناد رقم المتابعة.',
              fr: 'Votre demande a été enregistrée avec succès.',
              en: 'Your request has been successfully registered.',
            },
          },
        },
      },
      include: { steps: true },
    });

    await writeAuditLog({
      actorId: request.user?.sub ?? null,
      actorRole: request.user?.role ?? null,
      action: 'SUBMIT_CITIZEN_REQUEST',
      entityType: 'CitizenRequest',
      entityId: created.id,
      afterJson: { trackingNumber: created.trackingNumber, type: created.type },
      ipAddress: request.ip,
    });

    return reply.status(201).send({
      trackingNumber: created.trackingNumber,
      status: created.status,
      type: created.type,
      createdAt: created.createdAt,
    });
  });

  // Suivi public sécurisé (par numéro de dossier + CIN pour les permis, zéro PII retournée)
  app.get('/requests/track', async (request, reply) => {
    const parsed = TrackRequestQuerySchema.safeParse(request.query);
    if (!parsed.success) {
      return reply.status(400).send({ error: 'Paramètres de suivi invalides', details: parsed.error.flatten() });
    }
    const { trackingNumber, cin } = parsed.data;

    const reqRecord = await prisma.citizenRequest.findUnique({
      where: { trackingNumber },
      include: {
        steps: {
          orderBy: { createdAt: 'asc' },
          select: {
            id: true,
            fromStatus: true,
            toStatus: true,
            publicNoteJson: true,
            createdAt: true,
          },
        },
      },
    });

    if (!reqRecord) {
      return reply.status(404).send({ error: 'Aucun dossier trouvé avec ces références.' });
    }

    const requiresCin =
      reqRecord.type === RequestType.BUILDING_PERMIT ||
      reqRecord.type === RequestType.ELECTRICITY_PERMIT ||
      reqRecord.type === RequestType.WATER_PERMIT;

    if (requiresCin && reqRecord.cinHash) {
      if (!cin || hmacCin(cin) !== reqRecord.cinHash) {
        return reply.status(403).send({
          error: 'CIN requis ou ne correspondant pas à ce dossier.',
        });
      }
    }

    // Retourne exclusivement les données non sensibles
    return {
      dossier: {
        trackingNumber: reqRecord.trackingNumber,
        type: reqRecord.type,
        status: reqRecord.status,
        priority: reqRecord.priority,
        subject: reqRecord.subject,
        cinMasked: reqRecord.cinMasked,
        createdAt: reqRecord.createdAt,
        updatedAt: reqRecord.updatedAt,
        resolvedAt: reqRecord.resolvedAt,
        steps: reqRecord.steps,
      },
    };
  });

  // Mes dossiers (Espace Citoyen connecté)
  app.get('/requests/mine', { preHandler: [requireAuth] }, async (request) => {
    const items = await prisma.citizenRequest.findMany({
      where: { ownerUserId: request.user.sub },
      orderBy: { createdAt: 'desc' },
      include: {
        steps: {
          orderBy: { createdAt: 'asc' },
          select: { id: true, toStatus: true, publicNoteJson: true, createdAt: true },
        },
      },
    });
    return { items };
  });

  // Liste complète Back-Office (Agents Techniques & Super Admin)
  app.get(
    '/requests',
    { preHandler: [requirePermission('complaints', 'read')] },
    async (request) => {
      const { type, status } = request.query as { type?: RequestType; status?: RequestStatus };
      const items = await prisma.citizenRequest.findMany({
        where: {
          ...(type ? { type } : {}),
          ...(status ? { status } : {}),
        },
        orderBy: { createdAt: 'desc' },
        include: {
          assignedAgent: { select: { id: true, fullName: true, username: true } },
          steps: { orderBy: { createdAt: 'asc' } },
        },
      });
      return { items };
    }
  );

  // Mise à jour statut + timeline
  app.patch(
    '/requests/:id/status',
    { preHandler: [requirePermission('complaints', 'moderate')] },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const parsed = UpdateRequestStatusSchema.safeParse(request.body);
      if (!parsed.success) return reply.status(400).send({ error: parsed.error.flatten() });

      const existing = await prisma.citizenRequest.findUnique({ where: { id } });
      if (!existing) return reply.status(404).send({ error: 'Demande introuvable' });

      const updated = await prisma.citizenRequest.update({
        where: { id },
        data: {
          status: parsed.data.toStatus,
          ...(parsed.data.priority ? { priority: parsed.data.priority } : {}),
          ...(parsed.data.toStatus === RequestStatus.RESOLVED || parsed.data.toStatus === RequestStatus.APPROVED
            ? { resolvedAt: new Date() }
            : {}),
          steps: {
            create: {
              fromStatus: existing.status,
              toStatus: parsed.data.toStatus,
              publicNoteJson: parsed.data.publicNoteJson ?? undefined,
              internalNote: parsed.data.internalNote,
              actorId: request.user.sub,
            },
          },
        },
        include: { steps: { orderBy: { createdAt: 'asc' } } },
      });

      await writeAuditLog({
        actorId: request.user.sub,
        actorRole: request.user.role,
        action: 'UPDATE_REQUEST_STATUS',
        entityType: 'CitizenRequest',
        entityId: id,
        beforeJson: { status: existing.status },
        afterJson: { status: updated.status },
        ipAddress: request.ip,
      });

      return { request: updated };
    }
  );

  app.post(
    '/requests/:id/assign',
    { preHandler: [requirePermission('complaints', 'moderate')] },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const parsed = AssignRequestSchema.safeParse(request.body);
      if (!parsed.success) return reply.status(400).send({ error: parsed.error.flatten() });

      const updated = await prisma.citizenRequest.update({
        where: { id },
        data: { assignedAgentId: parsed.data.agentId },
      });
      return { request: updated };
    }
  );
}
