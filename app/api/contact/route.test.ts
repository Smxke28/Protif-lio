// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@/app/lib/rateLimit', () => ({
  rateLimit: vi.fn().mockResolvedValue({ ok: true, retryAfter: 0 }),
  getClientIp: vi.fn(() => '127.0.0.1'),
}));

const { sendMock } = vi.hoisted(() => ({ sendMock: vi.fn() }));

vi.mock('resend', () => ({
  Resend: vi.fn().mockImplementation(function () {
    return { emails: { send: sendMock } };
  }),
}));

// Importado depois do mock (o mock do vi.mock é hoisted, então a ordem no
// arquivo não importa, mas o import só é resolvido aqui).
import { POST } from './route';

function makeRequest(body: unknown) {
  return new Request('http://localhost/api/contact', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

describe('POST /api/contact', () => {
  beforeEach(() => {
    sendMock.mockReset();
  });

  it('descarta silenciosamente quando o honeypot (campo "website") está preenchido', async () => {
    const res = await POST(
      makeRequest({ name: 'Bot', email: 'bot@spam.com', message: 'oi', website: 'http://spam.com' })
    );
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json).toEqual({ success: true });
    expect(sendMock).not.toHaveBeenCalled();
  });

  it('retorna 400 quando faltam campos obrigatórios', async () => {
    const res = await POST(makeRequest({ name: 'Juan', email: '', message: 'Olá' }));
    const json = await res.json();

    expect(res.status).toBe(400);
    expect(json.success).toBe(false);
    expect(sendMock).not.toHaveBeenCalled();
  });

  it('envia o e-mail via Resend e retorna sucesso com dados válidos', async () => {
    sendMock.mockResolvedValueOnce({ data: { id: 'email-123' }, error: null });

    const res = await POST(
      makeRequest({ name: 'Juan', email: 'juan@example.com', message: 'Quero um orçamento' })
    );
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json).toEqual({ success: true, id: 'email-123' });
    expect(sendMock).toHaveBeenCalledTimes(1);
    expect(sendMock).toHaveBeenCalledWith(
      expect.objectContaining({
        replyTo: 'juan@example.com',
        subject: 'Contato de Juan',
      })
    );
  });

  it('retorna 500 quando o Resend responde com erro', async () => {
    sendMock.mockResolvedValueOnce({ data: null, error: { message: 'Falha no envio' } });

    const res = await POST(
      makeRequest({ name: 'Juan', email: 'juan@example.com', message: 'Teste' })
    );
    const json = await res.json();

    expect(res.status).toBe(500);
    expect(json.success).toBe(false);
    expect(json.error).not.toContain('Falha no envio');
  });

  it('retorna 400 quando o corpo é malformado', async () => {
    const badRequest = new Request('http://localhost/api/contact', {
      method: 'POST',
      body: '{ isso não é json',
    });

    const res = await POST(badRequest);
    const json = await res.json();

    expect(res.status).toBe(400);
    expect(json.success).toBe(false);
  });

  it('retorna 400 para e-mail com formato inválido', async () => {
    const res = await POST(makeRequest({ name: 'Juan', email: 'nao-e-email', message: 'Olá' }));

    expect(res.status).toBe(400);
    expect(sendMock).not.toHaveBeenCalled();
  });

  it('retorna 400 quando os campos não são texto', async () => {
    const res = await POST(makeRequest({ name: { x: 1 }, email: 'a@b.co', message: ['oi'] }));

    expect(res.status).toBe(400);
    expect(sendMock).not.toHaveBeenCalled();
  });

  it('remove quebras de linha do nome antes de montar o assunto', async () => {
    sendMock.mockResolvedValueOnce({ data: { id: 'x' }, error: null });

    await POST(makeRequest({ name: 'Juan\r\nBcc: x@y.com', email: 'a@b.co', message: 'Olá' }));

    expect(sendMock.mock.calls[0][0].subject).toBe('Contato de Juan Bcc: x@y.com');
  });

  it('retorna 429 quando o rate limit estoura', async () => {
    const { rateLimit } = await import('@/app/lib/rateLimit');
    vi.mocked(rateLimit).mockResolvedValueOnce({ ok: false, retryAfter: 30 });

    const res = await POST(makeRequest({ name: 'Juan', email: 'a@b.co', message: 'Olá' }));

    expect(res.status).toBe(429);
    expect(res.headers.get('Retry-After')).toBe('30');
    expect(sendMock).not.toHaveBeenCalled();
  });
});
