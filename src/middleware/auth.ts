import type { NextFunction, Request, Response } from 'express';
import { eq } from 'drizzle-orm';
import { db } from '../db/index.ts';
import { users } from '../db/schema.ts';
import { adminAuth } from '../lib/firebase-admin.ts';
import { verifySessionToken } from '../lib/auth.ts';

export type DbUser = typeof users.$inferSelect;

export interface AuthRequest extends Request {
  dbUser?: DbUser;
  authMethod?: 'bearer' | 'firebase' | 'cookie';
}

const OWNER_ADMIN_EMAIL = 'aquinanil79@gmail.com';

function parseCookie(cookieHeader: string | undefined, name: string): string | null {
  if (!cookieHeader) return null;
  const pairs = cookieHeader.split(';');
  for (const pair of pairs) {
    const idx = pair.indexOf('=');
    if (idx === -1) continue;
    const k = pair.slice(0, idx).trim();
    const v = pair.slice(idx + 1).trim();
    if (k === name) {
      try {
        return decodeURIComponent(v);
      } catch {
        return v;
      }
    }
  }
  return null;
}

export async function getOrCreateGoogleUser(decoded: {
  uid: string;
  email?: string;
  name?: string;
  picture?: string;
}): Promise<DbUser> {
  const email = (decoded.email || `${decoded.uid}@studora.local`).toLowerCase();
  const baseUsername = (decoded.name || email.split('@')[0] || 'student')
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '')
    .slice(0, 18) || 'student';

  const existingByEmail = await db.select().from(users).where(eq(users.email, email)).limit(1);
  if (existingByEmail.length > 0) {
    const u = existingByEmail[0];
    const shouldBeAdmin = email === OWNER_ADMIN_EMAIL ? 'admin' : u.role;
    const updated = await db
      .update(users)
      .set({
        uid: decoded.uid,
        role: shouldBeAdmin,
        avatarUrl: u.avatarUrl || decoded.picture || null,
      })
      .where(eq(users.id, u.id))
      .returning();
    return updated[0];
  }

  const uniqueSuffix = decoded.uid.slice(0, 5).toLowerCase();
  const username = `${baseUsername}_${uniqueSuffix}`;
  const fullName = decoded.name || email.split('@')[0] || 'Studora Student';
  const role = email === OWNER_ADMIN_EMAIL ? 'admin' : 'student';

  const inserted = await db
    .insert(users)
    .values({
      uid: decoded.uid,
      email,
      username,
      fullName,
      avatarUrl: decoded.picture || null,
      role,
      classLevel: 'Class 12',
      board: 'Kerala State',
      syllabus: 'SCERT Kerala',
      subjects: ['Physics', 'Chemistry', 'Mathematics'],
      interests: ['Board Exam Prep', 'Concept Notes'],
    })
    .onConflictDoUpdate({
      target: users.uid,
      set: { email },
    })
    .returning();

  return inserted[0];
}

async function resolveUserFromRequest(req: AuthRequest): Promise<{ user: DbUser | null; method?: 'bearer' | 'firebase' | 'cookie' }> {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice('Bearer '.length).trim();
    if (token.startsWith('st_')) {
      const payload = verifySessionToken(token);
      if (payload) {
        const rows = await db.select().from(users).where(eq(users.id, payload.userId)).limit(1);
        if (rows[0]) return { user: rows[0], method: 'bearer' };
      }
      return { user: null };
    }

    try {
      const decoded = await adminAuth.verifyIdToken(token);
      const user = await getOrCreateGoogleUser({
        uid: decoded.uid,
        email: decoded.email,
        name: decoded.name,
        picture: decoded.picture,
      });
      return { user, method: 'firebase' };
    } catch {
      return { user: null };
    }
  }

  const cookieToken = parseCookie(req.headers.cookie, 'studora_session');
  if (cookieToken) {
    const payload = verifySessionToken(cookieToken);
    if (payload) {
      const rows = await db.select().from(users).where(eq(users.id, payload.userId)).limit(1);
      if (rows[0]) return { user: rows[0], method: 'cookie' };
    }
  }

  return { user: null };
}

export const optionalAuth = async (req: AuthRequest, _res: Response, next: NextFunction) => {
  try {
    const { user, method } = await resolveUserFromRequest(req);
    if (user && !user.isSuspended) {
      req.dbUser = user;
      req.authMethod = method;
    }
  } catch (err) {
    console.error('optionalAuth error:', err);
  }
  next();
};

export const requireAuth = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { user, method } = await resolveUserFromRequest(req);
    if (!user) {
      return res.status(401).json({ error: 'Please sign in to continue.' });
    }
    if (user.isSuspended) {
      return res.status(403).json({ error: 'This account has been suspended by an administrator.' });
    }
    // CSRF guard for cookie-authenticated mutations
    if (method === 'cookie' && !['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
      const requestedWith = req.headers['x-requested-with'];
      const origin = req.headers.origin;
      const host = req.headers['x-forwarded-host'] || req.headers.host;
      const originHost = origin ? (() => { try { return new URL(origin).host; } catch { return ''; } })() : '';
      if (requestedWith !== 'StudoraApp' && (!originHost || originHost !== host)) {
        return res.status(403).json({ error: 'Cross-site request verification failed.' });
      }
    }
    req.dbUser = user;
    req.authMethod = method;
    next();
  } catch (err) {
    console.error('requireAuth error:', err);
    return res.status(401).json({ error: 'Authentication verification failed.' });
  }
};

export const requireAdmin = async (req: AuthRequest, res: Response, next: NextFunction) => {
  await requireAuth(req, res, () => {
    if (!req.dbUser || req.dbUser.role !== 'admin') {
      return res.status(403).json({ error: 'Administrator permissions are required for this action.' });
    }
    next();
  });
};
