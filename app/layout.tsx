import type { Metadata, Viewport } from "next";
import { Figtree } from "next/font/google";
import localFont from "next/font/local";
import { CookieConsent } from "@/components/privacy/cookie-consent";
import "./globals.css";

/** Texto corrido e interface: limpa e fácil de ler no celular. */
const sans = Figtree({
  variable: "--ff-sans",
  subsets: ["latin"],
  display: "swap",
});

/**
 * Títulos: Fraunces (SIL OFL 1.1, ver app/fonts/OFL-Fraunces.txt), já com o
 * eixo "SOFT" fixo em 100 e pesos de 500 a 700, para o arquivo ficar pequeno.
 */
const titulos = localFont({
  src: "./fonts/fraunces-soft-latin.woff2",
  variable: "--ff-display",
  weight: "500 700",
  display: "swap",
  fallback: ["Georgia", "Times New Roman", "serif"],
  adjustFontFallback: "Times New Roman",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://guavacampo.netlify.app";

const descricao =
  "Cursos gratuitos do SENAR-SP em São José dos Campos para produtores, trabalhadores rurais e suas famílias. Consulte as turmas abertas e faça sua inscrição online.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Cursos SENAR-SP · Sindicato Rural de São José dos Campos",
    template: "%s · Sindicato Rural de São José dos Campos",
  },
  description: descricao,
  keywords: ["SENAR-SP", "Sindicato Rural", "São José dos Campos", "cursos rurais gratuitos", "Formação Profissional Rural"],
  openGraph: {
    type: "website",
    locale: "pt_BR",
    url: siteUrl,
    siteName: "Sindicato Rural de São José dos Campos",
    title: "Cursos gratuitos do SENAR-SP em São José dos Campos",
    description: descricao,
    images: [{ url: "/og.jpg", width: 1200, height: 630, alt: "Cursos SENAR do Sindicato Rural de São José dos Campos" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Cursos gratuitos do SENAR-SP em São José dos Campos",
    description: descricao,
    images: ["/og.jpg"],
  },
};

export const viewport: Viewport = {
  themeColor: "#087a3d",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR" className={`${sans.variable} ${titulos.variable}`}>
      <body>
        {children}
        <CookieConsent />
      </body>
    </html>
  );
}
