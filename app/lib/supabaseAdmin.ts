import { createClient } from '@supabase/supabase-js';

/**
 * Cliente com Service Role. SÓ pode ser usado em código de servidor
 * (rotas de API). Nunca importe isso em componente 'use client'.
 * As tabelas não têm policy para "anon": tudo passa por aqui.
 */
export function getSupabaseAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) throw new Error('Supabase não configurado no servidor.');
  return createClient(url, serviceKey, { auth: { persistSession: false } });
}
