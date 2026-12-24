// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { getClientIp, rateLimit } from './rateLimit';

function req(ip: string) {
  return new Request('http://localhost/x', { method: 'POST', headers: { 'x-forwarded-for': ip } });
}

describe('rateLimit (memória)', () => {
  it('permite até o limite e bloqueia a requisição seguinte', async () => {
    const r = req('10.0.0.1');
    for (let i = 0; i < 3; i++) expect((await rateLimit(r, 'teste-a', 3, 60)).ok).toBe(true);

    const blocked = await rateLimit(r, 'teste-a', 3, 60);
    expect(blocked.ok).toBe(false);
    expect(blocked.retryAfter).toBeGreaterThan(0);
  });

  it('conta IPs e buckets separadamente', async () => {
    await rateLimit(req('10.0.0.2'), 'teste-b', 1, 60);

    expect((await rateLimit(req('10.0.0.3'), 'teste-b', 1, 60)).ok).toBe(true);
    expect((await rateLimit(req('10.0.0.2'), 'teste-c', 1, 60)).ok).toBe(true);
    expect((await rateLimit(req('10.0.0.2'), 'teste-b', 1, 60)).ok).toBe(false);
  });
});

describe('getClientIp', () => {
  it('usa o primeiro IP de x-forwarded-for', () => {
    expect(getClientIp(req('203.0.113.9, 70.0.0.1'))).toBe('203.0.113.9');
  });

  it('retorna "unknown" sem cabeçalhos', () => {
    expect(getClientIp(new Request('http://localhost/x'))).toBe('unknown');
  });
});
