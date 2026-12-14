import crypto from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import { prisma, Role } from '@tataouine/db';
import { z } from 'zod';
import { encryptCin, hashPassword, hmacCin, verifyPassword } from '../../utils/crypto.js';
import { requireAuth } from '../../plugins/auth.js';
import { writeAuditLog } from '../../plugins/audit.js';

const RegisterSchema = z.object({
  username: z.string().trim().min(3).max(40).regex(/^[a-zA-Z0-9_-]+$/),
  email: z.string().trim().email(),
  password: z.string().min(8).max(128),
  fullName: z.string().trim().min(2).max(120),
  phone: z.string().trim().max(30).optional(),
  cin: z.string().trim().regex(/^\d{8}$/).optional(),
  preferredLocale: z.enum(['ar', 'fr', 'en']).default('fr'),
});

const LoginSchema = z.object({
  identifier: z.string().trim().min(1), // email ou username
  password: z.string().min(1),
});

export async function authRoutes(app: FastifyInstance) {
  app.post('/register', async (request, reply) => {
    const parsed = RegisterSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: 'Données invalides', details: parsed.error.flatten() });
    }
    const { username, email, password, fullName, phone, cin, preferredLocale } = parsed.data;

    const cinHashValue = cin ? hmacCin(cin) : null;
    const existing = await prisma.user.findFirst({
      where: {
        OR: [{ email }, { username }, ...(cinHashValue ? [{ cinHash: cinHashValue }] : [])],
      },
    });
    if (existing) {
      return reply.status(409).send({ error: 'Nom d’utilisateur, email ou CIN déjà utilisé.' });
    }

    const user = await prisma.user.create({
      data: {
        username,
        email,
        passwordHash: hashPassword(password),
        fullName,
        phone,
        cinEncrypted: cin ? encryptCin(cin) : null,
        cinHash: cinHashValue,
        role: Role.CITIZEN, // Toujours CITIZEN à l'inscription publique
        preferredLocale,
      },
      select: {
        id: true,
        username: true,
        email: true,
        fullName: true,
        role: true,
        preferredLocale: true,
        createdAt: true,
      },
    });

    await writeAuditLog({
      actorId: user.id,
      actorRole: user.role,
      action: 'CITIZEN_REGISTER',
      entityType: 'User',
      entityId: user.id,
      ipAddress: request.ip,
    });

    const token = app.jwt.sign({ sub: user.id, role: user.role, username: user.username });
    reply.setCookie('tat_token', token, {
      path: '/',
      httpOnly: true,
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7,
    });

    return reply.status(201).send({ user, token });
  });

  app.post('/login', async (request, reply) => {
    const parsed = LoginSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: 'Identifiants requis' });
    }
    const { identifier, password } = parsed.data;
    const user = await prisma.user.findFirst({
      where: {
        OR: [{ email: identifier }, { username: identifier }],
        isActive: true,
      },
    });
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return reply.status(401).send({ error: 'Identifiant ou mot de passe incorrect.' });
    }

    await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });

    const token = app.jwt.sign({ sub: user.id, role: user.role, username: user.username });
    reply.setCookie('tat_token', token, {
      path: '/',
      httpOnly: true,
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7,
    });

    return {
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
        preferredLocale: user.preferredLocale,
      },
    };
  });

  app.post('/logout', async (_request, reply) => {
    reply.clearCookie('tat_token', { path: '/' });
    return { ok: true };
  });

  app.get('/me', { preHandler: [requireAuth] }, async (request) => {
    const user = await prisma.user.findUnique({
      where: { id: request.user.sub },
      select: {
        id: true,
        username: true,
        email: true,
        fullName: true,
        phone: true,
        role: true,
        preferredLocale: true,
        createdAt: true,
        lastLoginAt: true,
      },
    });
    return { user };
  });

  app.post('/forgot-password', async (request, reply) => {
    const schema = z.object({ email: z.string().email() });
    const parsed = schema.safeParse(request.body);
    if (!parsed.success) return reply.status(400).send({ error: 'Email invalide' });

    const user = await prisma.user.findUnique({ where: { email: parsed.data.email } });
    if (user) {
      const rawToken = crypto.randomBytes(24).toString('hex');
      const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
      await prisma.passwordResetToken.create({
        data: {
          userId: user.id,
          tokenHash,
          expiresAt: new Date(Date.now() + 1000 * 60 * 30),
        },
      });
    }
    return {
      message: 'Si cet email est enregistré, une procédure de réinitialisation a été initiée.',
    };
  });

  app.post('/forgot-username', async (request, reply) => {
    const schema = z.object({ email: z.string().email() });
    const parsed = schema.safeParse(request.body);
    if (!parsed.success) return reply.status(400).send({ error: 'Email invalide' });
    return {
      message: "Si cet email est enregistré, un rappel d'identifiant a été envoyé.",
    };
  });

  app.post('/reset-password', async (request, reply) => {
    const schema = z.object({ token: z.string().min(10), newPassword: z.string().min(8) });
    const parsed = schema.safeParse(request.body);
    if (!parsed.success) return reply.status(400).send({ error: 'Données invalides' });

    const tokenHash = crypto.createHash('sha256').update(parsed.data.token).digest('hex');
    const reset = await prisma.passwordResetToken.findUnique({ where: { tokenHash } });
    if (!reset || reset.usedAt || reset.expiresAt < new Date()) {
      return reply.status(400).send({ error: 'Jeton invalide ou expiré' });
    }

    await prisma.$transaction([
      prisma.user.update({
        where: { id: reset.userId },
        data: { passwordHash: hashPassword(parsed.data.newPassword) },
      }),
      prisma.passwordResetToken.update({
        where: { id: reset.id },
        data: { usedAt: new Date() },
      }),
    ]);

    return { ok: true };
  });
}
