import { NextResponse } from 'next/server';
import { Resend } from 'resend';
import { BadRequestError, badRequest, readJson, serverError, tooManyRequests } from '@/app/lib/api';
import { rateLimit } from '@/app/lib/rateLimit';

const resend = new Resend(process.env.RESEND_API_KEY);

const MAX_NAME = 100;
const MAX_EMAIL = 254;
const MAX_MESSAGE = 2000;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function text(value: unknown, max: number): string {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

export async function POST(req: Request): Promise<Response> {
  try {
    const limit = await rateLimit(req, 'contact', 5, 600);
    if (!limit.ok) return tooManyRequests(limit);

    const body = await readJson(req);

    // Honeypot: bots preenchem esse campo invisível. Finge sucesso e descarta.
    if (typeof body.website === 'string' && body.website.trim().length > 0) {
      return NextResponse.json({ success: true });
    }

    const name = text(body.name, MAX_NAME).replace(/[\r\n]+/g, ' ');
    const email = text(body.email, MAX_EMAIL);
    const message = text(body.message, MAX_MESSAGE);

    if (!name || !message || !EMAIL_RE.test(email)) {
      return badRequest();
    }

    const result = await resend.emails.send({
      from: 'onboarding@resend.dev',
      to: process.env.CONTACT_EMAIL_USER!,
      replyTo: email,
      subject: `Contato de ${name}`,
      text: `Nome: ${name}\nEmail: ${email}\n\nMensagem:\n${message}`,
    });

    if (result?.error) {
      console.error('❌ Resend recusou o e-mail de contato:', result.error.name);
      return serverError('Não foi possível enviar sua mensagem agora.');
    }

    return NextResponse.json({ success: true, id: result?.data?.id });
  } catch (error) {
    if (error instanceof BadRequestError) return badRequest(error.message);
    console.error('❌ Erro na rota de contato:', error instanceof Error ? error.message : 'desconhecido');
    return serverError('Não foi possível enviar sua mensagem agora.');
  }
}
