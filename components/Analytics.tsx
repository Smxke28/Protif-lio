'use client';

import { useCallback, useEffect, useState } from 'react';
import Script from 'next/script';
import Link from 'next/link';

const GA_ID = 'G-299F5SYYYJ';
const STORAGE_KEY = 'cookie-consent';
export const OPEN_PREFERENCES_EVENT = 'open-cookie-preferences';

type Consent = 'granted' | 'denied' | null;

function readConsent(): Consent {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return value === 'granted' || value === 'denied' ? value : null;
  } catch {
    return null;
  }
}

/**
 * Carrega o Google Analytics (GA4) somente depois que o visitante aceita.
 * Sem consentimento, nenhum script do Google é baixado e nenhum cookie é criado.
 */
export default function Analytics() {
  const [consent, setConsent] = useState<Consent>(null);
  const [ready, setReady] = useState(false);
  const [bannerOpen, setBannerOpen] = useState(false);

  useEffect(() => {
    const saved = readConsent();
    setConsent(saved);
    setBannerOpen(saved === null);
    setReady(true);

    const reopen = () => setBannerOpen(true);
    window.addEventListener(OPEN_PREFERENCES_EVENT, reopen);
    return () => window.removeEventListener(OPEN_PREFERENCES_EVENT, reopen);
  }, []);

  const choose = useCallback((value: 'granted' | 'denied') => {
    try {
      localStorage.setItem(STORAGE_KEY, value);
    } catch {
      /* armazenamento indisponível: vale só para esta visita */
    }
    // Ao recusar depois de ter aceitado, recarrega para descartar o GA da página.
    if (value === 'denied' && consent === 'granted') {
      window.location.reload();
      return;
    }
    setConsent(value);
    setBannerOpen(false);
  }, [consent]);

  if (!ready) return null;

  return (
    <>
      {consent === 'granted' && (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} strategy="afterInteractive" />
          <Script id="ga4" strategy="afterInteractive">
            {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', '${GA_ID}');`}
          </Script>
        </>
      )}

      {bannerOpen && (
        <div
          role="dialog"
          aria-label="Preferências de cookies"
          className="fixed bottom-4 left-4 right-4 z-[60] mx-auto max-w-xl rounded-xl border border-white/10 bg-slate-900/95 p-4 text-slate-100 shadow-2xl backdrop-blur"
        >
          <p className="text-sm leading-relaxed">
            Uso o Google Analytics para entender como o site é usado e melhorá-lo. Ele só é ativado se você
            aceitar. Detalhes na{' '}
            <Link href="/privacidade" className="underline underline-offset-2 text-cyan-300">
              Política de Privacidade
            </Link>
            .
          </p>
          <div className="mt-3 flex flex-wrap justify-end gap-2">
            <button
              type="button"
              onClick={() => choose('denied')}
              className="rounded-lg border border-white/20 px-4 py-2 text-sm hover:bg-white/10"
            >
              Recusar
            </button>
            <button
              type="button"
              onClick={() => choose('granted')}
              className="rounded-lg bg-cyan-400 px-4 py-2 text-sm font-semibold text-slate-900 hover:bg-cyan-300"
            >
              Aceitar
            </button>
          </div>
        </div>
      )}
    </>
  );
}
