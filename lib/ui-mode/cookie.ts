import { cookies } from "next/headers";

import { ehModo, UI_MODE_COOKIE, type UiMode } from "./modos";

export { UI_MODE_COOKIE, type UiMode } from "./modos";

// Modo de exibição, escolhido por aparelho, como o tema. `null` = nunca
// escolheu: o app mostra a tela de escolha na primeira entrada em viewport
// mobile (ver ModoChooser). O padrão efetivo é "simples" (layout atual), então
// quem nunca escolheu não muda em nada.
//
// Simples e Minimalista mudam só o celular. O Moderno (painel em blocos) muda
// também o computador: menu lateral, busca no topo e o painel novo.
export async function getUiModeFromCookie(): Promise<UiMode | null> {
  const store = await cookies();
  const value = store.get(UI_MODE_COOKIE)?.value;
  return ehModo(value) ? value : null;
}
