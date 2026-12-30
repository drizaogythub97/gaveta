import { expect, test } from "@playwright/test";

/**
 * Todo script da página leva o nonce da CSP — sem ele o navegador o bloqueia
 * (`strict-dynamic`) e a tela nunca termina de montar.
 *
 * Incidente de 30/12/2026: o proxy punha a CSP só na resposta, e o Next tira
 * o nonce do header da REQUISIÇÃO. Os painéis dos dois apps ficaram presos no
 * carregamento, sem nenhum erro no servidor — por isso a guarda olha o HTML
 * e o console do navegador, e não o status da resposta. Ver `proxy.ts`.
 */

test("todo script da página leva o nonce da CSP", async ({ request }) => {
  const resposta = await request.get("/login");
  const csp = resposta.headers()["content-security-policy"] ?? "";
  const nonce = /'nonce-([^']+)'/.exec(csp)?.[1];
  expect(nonce, "a resposta precisa de uma CSP com nonce").toBeTruthy();

  const scripts = (await resposta.text()).match(/<script\b[^>]*>/g) ?? [];
  expect(scripts.length).toBeGreaterThan(0);
  expect(
    scripts.filter((script) => !script.includes(`nonce="${nonce}"`)),
    "scripts sem o nonce da CSP",
  ).toEqual([]);
});

test("o navegador não bloqueia nenhum script pela CSP", async ({ page }) => {
  const bloqueios: string[] = [];
  page.on("console", (mensagem) => {
    if (
      mensagem.type() === "error" &&
      /Content Security Policy/.test(mensagem.text())
    ) {
      bloqueios.push(mensagem.text().slice(0, 200));
    }
  });

  await page.goto("/login");
  await page.waitForLoadState("networkidle");
  expect(bloqueios).toEqual([]);
});
