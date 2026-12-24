/**
 * Rate limit por IP para as rotas POST públicas.
 *
 * - Com UPSTASH_REDIS_REST_URL e UPSTASH_REDIS_REST_TOKEN configurados, o
 *   contador fica no Redis da Upstash (vale para todas as instâncias da Vercel).
 * - Sem elas, cai para um contador em memória. Em serverless isso é só um
 *   freio por instância: ajuda, mas não é garantia. Configure a Upstash.
 */

export type RateLimitResult = { ok: boolean; retryAfter: number };

const memory = new Map<string, { count: number; resetAt: number }>();

export function getClientIp(req: Request): string {
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim() || 'unknown';
  return req.headers.get('x-real-ip')?.trim() || 'unknown';
}

function memoryLimit(key: string, limit: number, windowSec: number): RateLimitResult {
  const now = Date.now();

  if (memory.size > 5000) {
    for (const [k, v] of memory) {
      if (v.resetAt <= now) memory.delete(k);
    }
  }

  const entry = memory.get(key);
  if (!entry || entry.resetAt <= now) {
    memory.set(key, { count: 1, resetAt: now + windowSec * 1000 });
    return { ok: true, retryAfter: 0 };
  }

  entry.count += 1;
  if (entry.count > limit) {
    return { ok: false, retryAfter: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)) };
  }
  return { ok: true, retryAfter: 0 };
}

async function upstashLimit(
  url: string,
  token: string,
  key: string,
  limit: number,
  windowSec: number
): Promise<RateLimitResult> {
  const res = await fetch(`${url}/pipeline`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify([
      ['INCR', key],
      ['EXPIRE', key, String(windowSec), 'NX'],
      ['TTL', key],
    ]),
    cache: 'no-store',
  });
  if (!res.ok) throw new Error(`Upstash ${res.status}`);

  const data = (await res.json()) as Array<{ result?: number }>;
  const count = Number(data?.[0]?.result ?? 0);
  const ttl = Number(data?.[2]?.result ?? windowSec);

  if (count > limit) return { ok: false, retryAfter: Math.max(1, ttl) };
  return { ok: true, retryAfter: 0 };
}

export async function rateLimit(
  req: Request,
  bucket: string,
  limit: number,
  windowSec: number
): Promise<RateLimitResult> {
  const key = `rl:${bucket}:${getClientIp(req)}`;
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;

  if (url && token) {
    try {
      return await upstashLimit(url, token, key, limit, windowSec);
    } catch (err) {
      console.error('⚠️ Rate limit (Upstash) indisponível, usando memória:', err);
    }
  }
  return memoryLimit(key, limit, windowSec);
}
