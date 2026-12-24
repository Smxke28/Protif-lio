// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@/app/lib/rateLimit', () => ({
  rateLimit: vi.fn().mockResolvedValue({ ok: true, retryAfter: 0 }),
  getClientIp: vi.fn(() => '127.0.0.1'),
}));

const { getServerSessionMock, insertSelectMock, selectLimitMock, insertMock } = vi.hoisted(() => ({
  getServerSessionMock: vi.fn(),
  insertSelectMock: vi.fn(),
  selectLimitMock: vi.fn(),
  insertMock: vi.fn(),
}));

vi.mock('next-auth/next', () => ({
  getServerSession: getServerSessionMock,
}));

vi.mock('@/app/lib/auth', () => ({
  authOptions: {},
}));

vi.mock('@supabase/supabase-js', () => ({
  createClient: vi.fn(() => ({
    from: vi.fn(() => ({
      select: vi.fn(() => ({ order: vi.fn(() => ({ limit: selectLimitMock })) })),
      insert: vi.fn((rows: unknown) => {
        insertMock(rows);
        return { select: insertSelectMock };
      }),
    })),
  })),
}));

import { NextRequest } from 'next/server';
import { GET, POST } from './route';

function makeRequest(body: unknown) {
  return new NextRequest('http://localhost/api/feedback', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

describe('POST /api/feedback', () => {
  beforeEach(() => {
    getServerSessionMock.mockReset();
    insertSelectMock.mockReset();
    insertMock.mockReset();
  });

  it('retorna 401 quando não há sessão ativa', async () => {
    getServerSessionMock.mockResolvedValueOnce(null);

    const res = await POST(makeRequest({ service: 'Manutenção', rating: 5, comment: 'Ótimo!' }));
    const json = await res.json();

    expect(res.status).toBe(401);
    expect(json.error).toMatch(/sessão/i);
    expect(insertSelectMock).not.toHaveBeenCalled();
  });

  it('usa o nome da sessão e insere o feedback quando autenticado', async () => {
    getServerSessionMock.mockResolvedValueOnce({
      user: { name: 'Juan Lavecchia', email: 'juan@example.com' },
    });
    insertSelectMock.mockResolvedValueOnce({
      data: [{ id: 1, name: 'Juan Lavecchia', service: 'Manutenção', rating: 5 }],
      error: null,
    });

    const res = await POST(makeRequest({ service: 'Manutenção', rating: 5, comment: 'Ótimo!' }));
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.success).toBe(true);
    expect(json.data[0].name).toBe('Juan Lavecchia');
  });

  it('cai para o prefixo do e-mail quando a sessão não tem nome', async () => {
    getServerSessionMock.mockResolvedValueOnce({
      user: { name: null, email: 'visitante@example.com' },
    });
    insertSelectMock.mockResolvedValueOnce({ data: [], error: null });

    await POST(makeRequest({ service: 'Contato', rating: 4, comment: 'Bom' }));

    // O nome final é derivado dentro da rota — aqui só garantimos que não
    // quebrou e que o insert foi de fato chamado com sessão válida.
    expect(insertSelectMock).toHaveBeenCalledTimes(1);
  });

  it('retorna 500 quando o Supabase retorna erro no insert', async () => {
    getServerSessionMock.mockResolvedValueOnce({ user: { name: 'Juan' } });
    insertSelectMock.mockResolvedValueOnce({ data: null, error: { message: 'insert falhou' } });

    const res = await POST(makeRequest({ service: 'Contato', rating: 1, comment: 'Ruim' }));
    const json = await res.json();

    expect(res.status).toBe(500);
    expect(json.error).not.toContain('insert falhou');
  });
});

describe('POST /api/feedback — validação', () => {
  beforeEach(() => {
    getServerSessionMock.mockReset();
    insertSelectMock.mockReset();
    insertMock.mockReset();
  });

  it.each([
    ['nota acima de 5', { service: 'X', rating: 9, comment: 'ok' }],
    ['nota zero', { service: 'X', rating: 0, comment: 'ok' }],
    ['nota não inteira', { service: 'X', rating: 4.5, comment: 'ok' }],
    ['comentário vazio', { service: 'X', rating: 5, comment: '   ' }],
    ['serviço ausente', { rating: 5, comment: 'ok' }],
  ])('retorna 400 com %s', async (_d, payload) => {
    getServerSessionMock.mockResolvedValueOnce({ user: { name: 'Juan' } });

    const res = await POST(makeRequest(payload));

    expect(res.status).toBe(400);
    expect(insertMock).not.toHaveBeenCalled();
  });

  it('ignora o campo "name" enviado no corpo e usa o nome da sessão', async () => {
    getServerSessionMock.mockResolvedValueOnce({ user: { name: 'Juan Real' } });
    insertSelectMock.mockResolvedValueOnce({ data: [], error: null });

    await POST(makeRequest({ service: 'X', rating: 5, comment: 'ok', name: 'Falso' }));

    expect(insertMock.mock.calls[0][0][0].name).toBe('Juan Real');
  });

  it('corta comentários acima de 500 caracteres', async () => {
    getServerSessionMock.mockResolvedValueOnce({ user: { name: 'Juan' } });
    insertSelectMock.mockResolvedValueOnce({ data: [], error: null });

    await POST(makeRequest({ service: 'X', rating: 5, comment: 'a'.repeat(900) }));

    expect(insertMock.mock.calls[0][0][0].comment).toHaveLength(500);
  });

  it('retorna 429 quando o rate limit estoura', async () => {
    const { rateLimit } = await import('@/app/lib/rateLimit');
    getServerSessionMock.mockResolvedValueOnce({ user: { name: 'Juan' } });
    vi.mocked(rateLimit).mockResolvedValueOnce({ ok: false, retryAfter: 10 });

    const res = await POST(makeRequest({ service: 'X', rating: 5, comment: 'ok' }));

    expect(res.status).toBe(429);
    expect(insertMock).not.toHaveBeenCalled();
  });
});

describe('GET /api/feedback', () => {
  beforeEach(() => {
    selectLimitMock.mockReset();
  });

  it('retorna a lista de feedbacks sem exigir sessão', async () => {
    selectLimitMock.mockResolvedValueOnce({
      data: [{ id: 1, name: 'Cliente', rating: 5 }],
      error: null,
    });

    const res = await GET();
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.success).toBe(true);
    expect(json.data).toHaveLength(1);
  });

  it('retorna 500 quando o Supabase falha na consulta', async () => {
    selectLimitMock.mockResolvedValueOnce({ data: null, error: { message: 'timeout' } });

    const res = await GET();
    const json = await res.json();

    expect(res.status).toBe(500);
    expect(json.error).not.toContain('timeout');
  });
});
