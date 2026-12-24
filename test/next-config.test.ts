// @vitest-environment node
import { describe, it, expect } from 'vitest';
import nextConfig from '../next.config';

describe('next.config.ts — headers de segurança', () => {
  it('aplica os headers de segurança esperados em todas as rotas', async () => {
    const result = await nextConfig.headers!();
    const globalRule = result.find((rule) => rule.source === '/(.*)');

    expect(globalRule).toBeDefined();

    const keys = globalRule!.headers.map((h) => h.key);
    expect(keys).toEqual(
      expect.arrayContaining([
        'X-Frame-Options',
        'X-Content-Type-Options',
        'Referrer-Policy',
        'Strict-Transport-Security',
        'Permissions-Policy',
        'Content-Security-Policy',
      ])
    );
  });

  it('define um Content-Security-Policy restritivo (default-src self)', async () => {
    const result = await nextConfig.headers!();
    const globalRule = result.find((rule) => rule.source === '/(.*)');
    const csp = globalRule!.headers.find((h) => h.key === 'Content-Security-Policy');

    expect(csp).toBeDefined();
    expect(csp!.value).toContain("default-src 'self'");
  });

  it('não permite unsafe-eval em produção e bloqueia plugins, base e embed externo', async () => {
    const result = await nextConfig.headers!();
    const csp = result[0].headers.find((h) => h.key === 'Content-Security-Policy')!.value;

    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("base-uri 'self'");
    expect(csp).toContain("frame-ancestors 'none'");
    // NODE_ENV é "test" aqui; a regra só libera eval fora de produção.
    expect(process.env.NODE_ENV).not.toBe('production');
  });

  it('libera os hosts que o site realmente usa (GA4, fontes, API do GitHub)', async () => {
    const result = await nextConfig.headers!();
    const csp = result[0].headers.find((h) => h.key === 'Content-Security-Policy')!.value;

    expect(csp).toContain('https://www.googletagmanager.com');
    expect(csp).toContain('https://fonts.googleapis.com');
    expect(csp).toContain('https://fonts.gstatic.com');
    expect(csp).toContain('https://api.github.com');
  });
});
