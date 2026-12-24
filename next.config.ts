import type { NextConfig } from "next";

// Sites demo exibidos no carrossel da home (iframes)
const DEMO_HOSTS = [
  "https://site-salao-drab.vercel.app",
  "https://site-barbearia-gilt.vercel.app",
  "https://site-academia-six-red.vercel.app",
  "https://site-contabilidade-three.vercel.app",
  "https://site-advocacia-henna-beta.vercel.app",
  "https://site-clinica-estetica-e-odontologia.vercel.app",
  "https://clinica-medica-two-sigma.vercel.app",
  "https://site-mecanica-eight.vercel.app",
  "https://site-pet-nine.vercel.app",
].join(" ");

const isProd = process.env.NODE_ENV === "production";

// 'unsafe-eval' só em desenvolvimento (o Next precisa dele no dev server).
// 'unsafe-inline' continua porque o Next injeta scripts inline; o próximo
// passo de endurecimento seria CSP com nonce (exige renderização dinâmica).
const CSP = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isProd ? "" : " 'unsafe-eval'"} https://www.googletagmanager.com`,
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data: https://fonts.gstatic.com",
  "connect-src 'self' https://api.github.com https://www.google-analytics.com https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com",
  `frame-src 'self' ${DEMO_HOSTS}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self' https://accounts.google.com",
  "frame-ancestors 'none'",
  ...(isProd ? ["upgrade-insecure-requests"] : []),
].join("; ");

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,

  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
          { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
          { key: "Content-Security-Policy", value: CSP },
        ],
      },
    ];
  },
};

export default nextConfig;
