import { createHmac, timingSafeEqual } from 'crypto';

const DEVELOPMENT_SECRET = 'freshcart-local-development-secret-change-before-deployment';

function getSecret(): string {
  const secret = process.env.SESSION_SECRET || (process.env.NODE_ENV === 'production' ? '' : DEVELOPMENT_SECRET);
  if (!secret) throw new Error('SESSION_SECRET must be configured in production.');
  return secret;
}

export function createSessionToken(userId: number): string {
  const id = String(userId);
  const signature = createHmac('sha256', getSecret()).update(id).digest('hex');
  return `${id}.${signature}`;
}

export function verifySessionToken(token?: string): number | null {
  if (!token || token.length > 256) return null;
  const [id, suppliedSignature, extra] = token.split('.');
  if (extra !== undefined || !/^\d+$/.test(id) || !suppliedSignature) return null;
  const expected = createHmac('sha256', getSecret()).update(id).digest();
  let supplied: Buffer;
  try { supplied = Buffer.from(suppliedSignature, 'hex'); } catch { return null; }
  if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) return null;
  const userId = Number(id);
  return Number.isSafeInteger(userId) && userId > 0 ? userId : null;
}
