import type { Metadata, Viewport } from "next";
import { Geist, Inter, Space_Grotesk } from "next/font/google";
import { headers } from "next/headers";
import "./globals.css";
import { PwaRegister } from "@/components/app/pwa-register";
import { cn } from "@/lib/utils";
import {
  THEME_COOKIE,
  THEME_COOKIE_MAX_AGE,
  resolveTheme,
  type Theme,
} from "@/lib/theme/cookie";
import { getUiModeFromCookie } from "@/lib/ui-mode/cookie";

const geist = Geist({ subsets: ["latin"], variable: "--font-sans" });

// Letra de dados do modo Moderno (títulos e números). `preload: false`: quem
// não usa o Moderno nunca baixa o arquivo — o navegador só busca a fonte
// quando alguma regra de CSS a usa.
const spaceGrotesk = Space_Grotesk({
  variable: "--font-dados",
  subsets: ["latin"],
  display: "swap",
  preload: false,
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const SITE_URL = "https://gaveta-erp.vercel.app";
const SITE_DESCRIPTION =
  "Frente de caixa e gestão simples para produtos, vendas e faturamento — acessível e fácil de usar.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Gaveta",
    template: "%s · Gaveta",
  },
  description: SITE_DESCRIPTION,
  applicationName: "Gaveta",
  openGraph: {
    type: "website",
    siteName: "Gaveta",
    title: "Gaveta",
    description: SITE_DESCRIPTION,
    locale: "pt_BR",
    url: SITE_URL,
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "Gaveta — frente de caixa e gestão simples",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Gaveta",
    description: SITE_DESCRIPTION,
    images: ["/og-image.png"],
  },
};

export const viewport: Viewport = {
  themeColor: "#1b7a43",
};

// Script injetado no <head> para aplicar o tema antes da hidratação,
// evitando o piscar branco→escuro (FOUC) em quem usa o modo escuro.
//
// O cookie manda quando existe (é o que o navegador tem em mãos, inclusive
// num documento vindo do cache). Quando falta — aparelho novo, cookie
// limpo —, vale o tema que o servidor resolveu a partir do perfil, e o
// script grava o cookie para as próximas visitas não consultarem o banco.
function themeInitScript(resolved: Theme, cookieName: string, maxAge: number) {
  return `
(function () {
  try {
    var d = document.documentElement;
    var m = document.cookie.match(/(?:^|; )${cookieName}=([^;]+)/);
    var v = m ? decodeURIComponent(m[1]) : null;
    if (v !== 'dark' && v !== 'light') {
      v = '${resolved}';
      document.cookie = '${cookieName}=' + v + ';path=/;max-age=${maxAge};samesite=lax';
    }
    if (v === 'dark') {
      d.classList.add('dark');
      d.style.colorScheme = 'dark';
    } else {
      d.classList.remove('dark');
      d.style.colorScheme = 'light';
    }
  } catch (e) {}
})();
`;
}

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const { theme } = await resolveTheme();
  const isDark = theme === "dark";
  const uiMode = await getUiModeFromCookie();
  const nonce = (await headers()).get("x-nonce") ?? undefined;

  return (
    <html
      lang="pt-BR"
      className={cn(
        "antialiased",
        inter.variable,
        "font-sans",
        geist.variable,
        spaceGrotesk.variable,
        isDark ? "dark" : undefined,
      )}
      style={{ colorScheme: isDark ? "dark" : "light" }}
      data-ui-mode={uiMode ?? undefined}
      suppressHydrationWarning
    >
      <head>
        <script
          nonce={nonce}
          dangerouslySetInnerHTML={{
            __html: themeInitScript(theme, THEME_COOKIE, THEME_COOKIE_MAX_AGE),
          }}
        />
      </head>
      <body className="bg-background text-foreground min-h-screen">
        {children}
        <PwaRegister />
      </body>
    </html>
  );
}
