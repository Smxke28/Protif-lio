import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/app/lib/auth';
import { BadRequestError, badRequest, readJson, tooManyRequests } from '@/app/lib/api';
import { rateLimit } from '@/app/lib/rateLimit';
import { getSupabaseAdmin } from '@/app/lib/supabaseAdmin';

export const dynamic = 'force-dynamic';

const MAX_SERVICE = 60;
const MAX_COMMENT = 500;
const MAX_NAME = 80;
const PUBLIC_COLUMNS = 'id, name, service, rating, comment, created_at';

// GET público: lista só as colunas que a página exibe.
export async function GET() {
  try {
    const { data, error } = await getSupabaseAdmin()
      .from('feedbacks')
      .select(PUBLIC_COLUMNS)
      .order('created_at', { ascending: false })
      .limit(100);

    if (error) throw error;

    return NextResponse.json({ success: true, data });
  } catch (err) {
    console.error('❌ Erro ao listar feedbacks:', err instanceof Error ? err.message : 'desconhecido');
    return NextResponse.json({ error: 'Erro ao carregar feedbacks.' }, { status: 500 });
  }
}

// POST: exige login (NextAuth) e grava com a service role no servidor.
export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions);

  if (!session || !session.user) {
    return NextResponse.json(
      { error: 'Sessão expirada ou não encontrada. Faça login novamente.' },
      { status: 401 }
    );
  }

  try {
    const limit = await rateLimit(request, 'feedback', 3, 600);
    if (!limit.ok) return tooManyRequests(limit);

    const body = await readJson(request);

    const service = typeof body.service === 'string' ? body.service.trim().slice(0, MAX_SERVICE) : '';
    const comment = typeof body.comment === 'string' ? body.comment.trim().slice(0, MAX_COMMENT) : '';
    const rating = Number(body.rating);

    if (!service || !comment || !Number.isInteger(rating) || rating < 1 || rating > 5) {
      return badRequest();
    }

    // O nome vem da sessão assinada, nunca do corpo da requisição.
    const finalName = (session.user.name || session.user.email?.split('@')[0] || 'Usuário').slice(0, MAX_NAME);

    const { data, error } = await getSupabaseAdmin()
      .from('feedbacks')
      .insert([{ name: finalName, service, rating, comment }])
      .select(PUBLIC_COLUMNS);

    if (error) throw error;

    return NextResponse.json({ success: true, data });
  } catch (err) {
    if (err instanceof BadRequestError) return badRequest(err.message);
    console.error('❌ Erro interno na rota de feedback:', err instanceof Error ? err.message : 'desconhecido');
    return NextResponse.json({ error: 'Erro interno ao salvar o feedback.' }, { status: 500 });
  }
}
