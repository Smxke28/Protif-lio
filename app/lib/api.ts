import { NextResponse } from 'next/server';
import type { RateLimitResult } from './rateLimit';

export const MAX_BODY_BYTES = 20_000;

export class BadRequestError extends Error {}

/** Lê o corpo JSON com limite de tamanho. Lança BadRequestError se inválido. */
export async function readJson(req: Request, maxBytes = MAX_BODY_BYTES): Promise<Record<string, unknown>> {
  const declared = Number(req.headers.get('content-length') ?? 0);
  if (declared > maxBytes) throw new BadRequestError('Corpo grande demais.');

  const text = await req.text();
  if (text.length > maxBytes) throw new BadRequestError('Corpo grande demais.');

  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new BadRequestError('JSON inválido.');
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    throw new BadRequestError('JSON inválido.');
  }
  return parsed as Record<string, unknown>;
}

export function tooManyRequests(result: RateLimitResult) {
  return NextResponse.json(
    { success: false, error: 'Muitas solicitações. Tente novamente em alguns minutos.' },
    { status: 429, headers: { 'Retry-After': String(result.retryAfter) } }
  );
}

export function badRequest(message = 'Dados incompletos ou inválidos.') {
  return NextResponse.json({ success: false, error: message }, { status: 400 });
}

export function serverError(message = 'Não foi possível concluir agora. Tente novamente em instantes.') {
  return NextResponse.json({ success: false, error: message }, { status: 500 });
}
