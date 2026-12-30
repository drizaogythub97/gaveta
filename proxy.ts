import { type NextRequest } from "next/server";

import { buildCsp } from "@/lib/security/csp";
import { updateSession } from "@/lib/supabase/middleware";

export async function proxy(request: NextRequest) {
  // Nonce unico por requisicao para a CSP. O Next tira o nonce do header
  // `Content-Security-Policy` da REQUISICAO e o poe nos proprios scripts
  // (`parseRequestHeaders`, em app-render); o `x-nonce` e para o layout.
  //
  // Incidente de 30/12/2026: a CSP ia so na resposta. O mesmo deploy que
  // passava nos testes em 18/11 parou em dezembro — sem mudanca nossa, a
  // plataforma deixou de entrega-la ao render —, os scripts do Next sairam
  // sem nonce, o navegador bloqueou todos (`strict-dynamic`) e os paineis
  // ficaram presos no carregamento. O padrao do guia do Next poe nos dois.
  const nonce = btoa(crypto.randomUUID());
  const csp = buildCsp(nonce);

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);

  const response = await updateSession(request, requestHeaders);
  response.headers.set("Content-Security-Policy", csp);
  return response;
}

export const config = {
  matcher: [
    /*
     * Aplica em todas as rotas exceto:
     * - _next/static (assets gerados)
     * - _next/image (otimizacao de imagem)
     * - favicon.ico, robots.txt, sitemap.xml
     * - manifest, service worker e Digital Asset Links (infra publica da PWA/TWA)
     * - arquivos com extensoes de imagem
     */
    "/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|manifest.webmanifest|sw\\.js|\\.well-known|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
