// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@/app/lib/rateLimit', () => ({
  rateLimit: vi.fn().mockResolvedValue({ ok: true, retryAfter: 0 }),
  getClientIp: vi.fn(() => '127.0.0.1'),
}));

const { insertSelectMock, sendMock, notifyWhatsAppMock, generateBriefingPdfMock } = vi.hoisted(() => ({
  insertSelectMock: vi.fn(),
  sendMock: vi.fn(),
  notifyWhatsAppMock: vi.fn(),
  generateBriefingPdfMock: vi.fn(),
}));

vi.mock('@supabase/supabase-js', () => ({
  createClient: vi.fn(() => ({
    from: vi.fn(() => ({
      insert: vi.fn((rows: unknown) => insertSelectMock(rows)),
    })),
  })),
}));

vi.mock('resend', () => ({
  Resend: vi.fn().mockImplementation(function () {
    return { emails: { send: sendMock } };
  }),
}));

vi.mock('@/app/lib/notifyWhatsApp', () => ({
  notifyWhatsApp: notifyWhatsAppMock,
}));

vi.mock('@/app/lib/generateBriefingPdf', () => ({
  generateBriefingPdf: generateBriefingPdfMock,
}));

import { NextRequest } from 'next/server';
import { POST } from './route';

const validPayload = {
  tipoAtendimento: 'pc_novo',
  objetivos: ['jogos'],
  preferenciaGPU: 'nvidia',
  preferenciaCPU: 'intel',
  display: 'ja_tenho',
  perifericos: 'so_pc',
  nome: 'Juan',
  contato: '32988887777',
};

function makeRequest(body: unknown) {
  return new NextRequest('http://localhost/api/pc-briefing', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

describe('POST /api/pc-briefing', () => {
  beforeEach(() => {
    insertSelectMock.mockReset();
    sendMock.mockReset();
    notifyWhatsAppMock.mockReset().mockResolvedValue(true);
    generateBriefingPdfMock.mockReset().mockResolvedValue(new Uint8Array());
  });

  it('descarta silenciosamente quando o honeypot está preenchido', async () => {
    const res = await POST(makeRequest({ ...validPayload, website: 'http://spam.com' }));
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json).toEqual({ success: true });
    expect(insertSelectMock).not.toHaveBeenCalled();
  });

  it.each([
    ['tipoAtendimento inválido', { tipoAtendimento: 'algo_invalido' }],
    ['objetivos vazio', { objetivos: [] }],
    ['preferenciaGPU fora do enum', { preferenciaGPU: 'apple' }],
    ['nome muito curto', { nome: 'J' }],
    ['contato muito curto', { contato: '1' }],
  ])('retorna 400 quando %s', async (_desc, override) => {
    const res = await POST(makeRequest({ ...validPayload, ...override }));
    const json = await res.json();

    expect(res.status).toBe(400);
    expect(json.success).toBe(false);
    expect(insertSelectMock).not.toHaveBeenCalled();
  });

  it('salva no Supabase, notifica WhatsApp e envia e-mail com PDF quando os dados são válidos', async () => {
    insertSelectMock.mockResolvedValueOnce({ data: [{ id: 1 }], error: null });
    sendMock.mockResolvedValueOnce({ data: { id: 'email-1' }, error: null });

    const res = await POST(makeRequest(validPayload));
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.success).toBe(true);
    expect(notifyWhatsAppMock).toHaveBeenCalledTimes(1);
    expect(generateBriefingPdfMock).toHaveBeenCalledTimes(1);
    expect(sendMock).toHaveBeenCalledTimes(1);
  });

  it('retorna 500 quando o insert no Supabase falha', async () => {
    insertSelectMock.mockResolvedValueOnce({ data: null, error: { message: 'db fora do ar' } });

    const res = await POST(makeRequest(validPayload));
    const json = await res.json();

    expect(res.status).toBe(500);
    expect(json.error).not.toContain('db fora do ar');
  });

  it('ainda retorna sucesso se o e-mail falhar depois do registro salvo (best-effort)', async () => {
    insertSelectMock.mockResolvedValueOnce({ data: [{ id: 1 }], error: null });
    sendMock.mockRejectedValueOnce(new Error('Resend fora do ar'));

    const res = await POST(makeRequest(validPayload));
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.success).toBe(true);
  });

  it('retorna 429 quando o rate limit estoura', async () => {
    const { rateLimit } = await import('@/app/lib/rateLimit');
    vi.mocked(rateLimit).mockResolvedValueOnce({ ok: false, retryAfter: 60 });

    const res = await POST(makeRequest(validPayload));

    expect(res.status).toBe(429);
    expect(insertSelectMock).not.toHaveBeenCalled();
  });

  it('retorna 400 quando o corpo não é JSON', async () => {
    const bad = new NextRequest('http://localhost/api/x', { method: 'POST', body: 'nao-json' });
    const res = await POST(bad);

    expect(res.status).toBe(400);
  });
});
