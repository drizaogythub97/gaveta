// Modos de exibição do Gaveta. Arquivo sem nada de servidor, para os
// componentes do navegador (Preferências, tela de escolha) usarem as mesmas
// constantes que o layout lê do cookie.

export const UI_MODE_COOKIE = "gaveta_ui_mode";

export const MODOS = ["simples", "minimalista", "moderno"] as const;
export type UiMode = (typeof MODOS)[number];

export function ehModo(valor: unknown): valor is UiMode {
  return typeof valor === "string" && (MODOS as readonly string[]).includes(valor);
}

/**
 * O Moderno troca a casca do app (menu lateral, busca no topo) e o painel,
 * que o servidor desenha; Simples e Minimalista só mudam o CSS. Por isso,
 * entrar ou sair do Moderno pede uma nova renderização do servidor.
 */
export function trocaPedeServidor(de: UiMode | null, para: UiMode): boolean {
  return (de === "moderno") !== (para === "moderno");
}

/**
 * Grava o modo neste aparelho (cookie de um ano) e aplica na hora no <html>.
 * Fica fora dos componentes: a regra react-hooks/immutability barra atribuir
 * a globais (document.cookie) dentro deles.
 */
export function gravarModoNoNavegador(modo: UiMode) {
  document.cookie = `${UI_MODE_COOKIE}=${modo}; path=/; max-age=31536000; samesite=lax`;
  document.documentElement.setAttribute("data-ui-mode", modo);
}
