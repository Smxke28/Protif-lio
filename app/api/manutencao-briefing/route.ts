import { NextRequest, NextResponse } from 'next/server';
import { Resend } from 'resend';
import { BadRequestError, badRequest, readJson, serverError, tooManyRequests } from '@/app/lib/api';
import { rateLimit } from '@/app/lib/rateLimit';
import { getSupabaseAdmin } from '@/app/lib/supabaseAdmin';
import { generateBriefingPdf } from '@/app/lib/generateBriefingPdf';
import { notifyWhatsApp } from '@/app/lib/notifyWhatsApp';

export const dynamic = 'force-dynamic';

const resend = new Resend(process.env.RESEND_API_KEY);

const ITENS = [
  'limpeza_fisica',
  'limpeza_software',
  'backup',
  'recuperacao_dados',
  'otimizacao',
  'antivirus',
  'atualizacao_drivers',
  'diagnostico_hardware',
  'config_rede',
  'formatacao',
  'pasta_termica',
  'outro',
] as const;

const ATENDIMENTOS = ['remoto', 'presencial', 'nao_sei'] as const;
const URGENCIAS = ['urgente', 'sem_pressa'] as const;

const MAX_TEXT = 300;

function isIn<T extends readonly string[]>(value: unknown, options: T): value is T[number] {
  return typeof value === 'string' && (options as readonly string[]).includes(value);
}

function isArrayOf<T extends readonly string[]>(value: unknown, options: T): value is T[number][] {
  return Array.isArray(value) && value.length > 0 && value.every((v) => isIn(v, options));
}

function clip(value: unknown): string {
  if (typeof value !== 'string') return '';
  return value.slice(0, MAX_TEXT).trim();
}

export async function POST(req: NextRequest) {
  try {
    const limit = await rateLimit(req, 'manutencao-briefing', 5, 600);
    if (!limit.ok) return tooManyRequests(limit);

    const body = await readJson(req);

    // Honeypot anti-spam
    if (typeof body.website === 'string' && body.website.trim().length > 0) {
      return NextResponse.json({ success: true });
    }

    const itens = body.itens;
    const atendimento = body.atendimento;
    const urgencia = body.urgencia;
    const nome = clip(body.nome);
    const contato = clip(body.contato);

    if (
      !isArrayOf(itens, ITENS) ||
      !isIn(atendimento, ATENDIMENTOS) ||
      !isIn(urgencia, URGENCIAS) ||
      nome.length < 2 ||
      contato.length < 4
    ) {
      return badRequest();
    }

    const record = {
      itens,
      outro_detalhe: itens.includes('outro') ? clip(body.outroDetalhe) : '',
      atendimento,
      urgencia,
      nome,
      contato,
    };


    // Inserção com privilégios de Admin (Service Role)
    const supabase = getSupabaseAdmin();
    const { error } = await supabase.from('manutencao_briefings').insert([record]);

    if (error) throw error;

    const summary = [
      { label: 'Nome', value: nome },
      { label: 'Contato', value: contato },
      { label: 'Itens', value: itens.join(', ') },
      { label: 'Outro (detalhe)', value: record.outro_detalhe },
      { label: 'Atendimento', value: atendimento },
      { label: 'Urgência', value: urgencia },
    ];

    const whatsappText = `🛠️ Nova solicitação de manutenção — ${nome}\nContato: ${contato}\nItens: ${itens.join(', ')}\nUrgência: ${urgencia}`;
    await notifyWhatsApp(whatsappText);

    try {
      const pdfBytes = await generateBriefingPdf('Solicitação de Manutenção', summary);

      const emailResult = await resend.emails.send({
        from: 'onboarding@resend.dev',
        to: process.env.CONTACT_EMAIL_USER!,
        subject: `Nova solicitação de manutenção — ${nome}`,
        text: summary
          .filter((f) => f.value)
          .map((f) => `${f.label}: ${f.value}`)
          .join('\n'),
        attachments: [
          {
            filename: `manutencao-${nome.normalize('NFD').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-+|-+$/g, '').toLowerCase() || 'cliente'}.pdf`,
            content: Buffer.from(pdfBytes),
          },
        ],
      });

      if (emailResult.error) {
        console.error('⚠️ Solicitação salva, mas Resend recusou o e-mail:', emailResult.error);
      }
    } catch (emailError) {
      console.error('⚠️ Solicitação salva, mas falhou ao notificar por e-mail:', emailError);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    if (error instanceof BadRequestError) return badRequest(error.message);
    console.error('❌ Erro ao processar briefing:', error instanceof Error ? error.message : 'desconhecido');
    return serverError();
  }
}
