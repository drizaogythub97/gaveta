import Image from "next/image";

// Import ESTÁTICO das logos, não caminho em texto. Com o caminho, o
// otimizador responde `max-age=0` e o navegador pergunta pela logo a cada
// abertura do app -- uma ida e volta inteira no celular. Importada, ela
// ganha URL com hash do conteúdo e cache imutável, e some do caminho
// crítico da abertura.
import logoColorida from "@/public/logo-mark.png";
import logoBranca from "@/public/logo-mono-white.png";
import Link from "next/link";
import { redirect } from "next/navigation";

import { AppNav } from "@/components/app/app-nav";
import { AppSwitcher } from "@/components/app/app-switcher";
import { BottomNav } from "@/components/app/bottom-nav";
import { BuscarTudo } from "@/components/app/moderno/buscar-tudo";
import { AcaoPrincipal, MenuLateral } from "@/components/app/moderno/menu-lateral";
import { TrocaDeApp } from "@/components/app/moderno/troca-de-app";
import { LogoutButton } from "@/components/app/logout-button";
import { ModoChooser } from "@/components/app/modo-chooser";
import { PersonalizationTip } from "@/components/app/personalization-tip";
import { ThemeSync } from "@/components/app/theme-sync";
import { Toaster } from "@/components/ui/sonner";
import { createClient, obterUsuario } from "@/lib/supabase/server";
import { parseTheme } from "@/lib/theme/theme";
import { getUiModeFromCookie } from "@/lib/ui-mode/cookie";
import { cn } from "@/lib/utils";

/**
 * Nome da loja com o nome do app embaixo ("Mercadinho da Vila / Gaveta"),
 * como no protótipo do Moderno. Sem nome próprio, só "Gaveta".
 */
function MarcaEmDuasLinhas({ nome, personalizada }: { nome: string; personalizada: boolean }) {
  return (
    <span className="flex min-w-0 flex-col leading-tight">
      <strong className="truncate text-[0.9375rem] font-bold">{nome}</strong>
      {personalizada ? (
        <span className="text-muted-foreground text-[0.8125rem]">Gaveta</span>
      ) : null}
    </span>
  );
}

/** Logo da loja (a personalizada, ou a do Gaveta: colorida no claro, branca no escuro). */
function LogoDaLoja({
  logoUrl,
  pequena,
}: {
  logoUrl: string | null;
  pequena?: boolean;
}) {
  const tamanho = pequena ? "size-8" : "size-10";
  if (logoUrl) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={logoUrl} alt="" className={cn(tamanho, "rounded-md object-cover")} />;
  }
  return (
    <>
      <Image
        src={logoColorida}
        alt=""
        width={40}
        height={40}
        className={cn(tamanho, "object-contain dark:hidden")}
      />
      <Image
        src={logoBranca}
        alt=""
        width={40}
        height={40}
        className={cn(tamanho, "hidden object-contain dark:block")}
      />
    </>
  );
}

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const user = await obterUsuario();

  if (!user) {
    redirect("/login");
  }

  // As duas consultas não dependem uma da outra: vão juntas. Cada viagem ao
  // banco em série é tempo que a pessoa espera com a tela em branco.
  const [{ data: profile }, { data: ecoPrefs }] = await Promise.all([
    supabase
      .from("profiles")
      .select("brand_name, brand_logo_path, theme")
      .eq("id", user.id)
      .maybeSingle(),
    // Atalho do ecossistema (opt-in, estágio 1): só aparece se o usuário
    // ligou o toggle em /ecossistema. A pref vale a conta (os dois apps).
    supabase
      .from("ecossistema_prefs")
      .select("switcher_ativo")
      .eq("user_id", user.id)
      .maybeSingle(),
  ]);

  // O tema vem junto do perfil que o cabeçalho já buscava — nenhuma consulta
  // a mais só para isso.
  const theme = parseTheme(profile?.theme as string | undefined) ?? "light";

  const customName = (profile?.brand_name as string | null) ?? null;
  const logoPath = profile?.brand_logo_path as string | null;
  const logoUrl = logoPath
    ? supabase.storage.from("brand-logos").getPublicUrl(logoPath).data.publicUrl
    : null;

  // Sem personalização, o cabeçalho volta à marca padrão do produto: "Gaveta".
  const brandName = customName ?? "Gaveta";
  const isPersonalized = Boolean(customName) || Boolean(logoPath);

  const displayName =
    (user.user_metadata?.full_name as string | undefined) ?? user.email;

  const uiMode = await getUiModeFromCookie();

  const mostrarSwitcher = Boolean(ecoPrefs?.switcher_ativo);

  // Modo Moderno (painel em blocos): menu lateral com os nomes e busca no
  // topo no computador; no celular, cabeçalho enxuto com a lupa e a mesma
  // barra de baixo do Minimalista (o variant `minimal` vale nos dois).
  if (uiMode === "moderno") {
    return (
      <div className="min-h-screen lg:grid lg:grid-cols-[16rem_minmax(0,1fr)]">
        <aside className="bg-card border-border sticky top-0 hidden h-screen flex-col gap-5 border-r p-4 lg:flex print:hidden">
          <Link
            href="/dashboard"
            className="text-foreground flex items-center gap-3 px-1.5 py-1"
          >
            <LogoDaLoja logoUrl={logoUrl} />
            <MarcaEmDuasLinhas nome={brandName} personalizada={Boolean(customName)} />
          </Link>
          <MenuLateral />
          <div className="mt-auto flex flex-col gap-3">
            {mostrarSwitcher ? <TrocaDeApp /> : null}
            <p
              className="text-muted-foreground truncate px-2 text-sm"
              aria-label="Usuário conectado"
            >
              {displayName}
            </p>
            <LogoutButton />
          </div>
        </aside>
        <div className="flex min-h-screen min-w-0 flex-col">
          <header className="bg-background border-border sticky top-0 z-30 border-b print:hidden">
            <div className="flex h-14 items-center gap-3 px-4 sm:h-16 lg:px-8">
              <Link
                href="/dashboard"
                className="text-foreground flex min-w-0 flex-1 items-center gap-2.5 lg:hidden"
              >
                <LogoDaLoja logoUrl={logoUrl} pequena />
                <MarcaEmDuasLinhas nome={brandName} personalizada={Boolean(customName)} />
              </Link>
              <div className="hidden flex-1 lg:block" />
              <BuscarTudo />
              {mostrarSwitcher ? (
                <span className="sm:hidden">
                  <TrocaDeApp compacto />
                </span>
              ) : null}
              <AcaoPrincipal />
              <div className="hidden items-center gap-2 sm:flex lg:hidden">
                {mostrarSwitcher ? <AppSwitcher /> : null}
                <LogoutButton />
              </div>
            </div>
            <div className="hidden sm:block lg:hidden">
              <AppNav />
            </div>
          </header>
          <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-5 max-sm:pb-24 lg:px-8 lg:py-6">
            {children}
          </main>
        </div>
        <BottomNav
          displayName={displayName ?? ""}
          mostrarSwitcher={mostrarSwitcher}
        />
        <ThemeSync theme={theme} />
        <Toaster />
        <PersonalizationTip isPersonalized={isPersonalized} />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col">
      {/* No modo Minimalista (só mobile) o header encolhe, o Sair migra para
          o painel "Mais" da barra inferior e a nav do topo some. */}
      <header className="border-border bg-background border-b print:hidden">
        <div className="minimal:max-sm:h-12 mx-auto flex h-16 w-full max-w-5xl items-center justify-between gap-3 px-4">
          <Link
            href="/dashboard"
            className="minimal:max-sm:text-lg text-foreground -my-1 flex items-center gap-3 py-1 text-xl font-semibold tracking-tight"
          >
            {logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={logoUrl}
                alt=""
                className="minimal:max-sm:size-8 size-10 rounded-md object-cover"
              />
            ) : (
              <>
                {/* Logo padrão Gaveta: colorida no claro, branca no escuro. */}
                <Image
                  src={logoColorida}
                  alt=""
                  width={40}
                  height={40}
                  className="minimal:max-sm:size-8 size-10 object-contain dark:hidden"
                />
                <Image
                  src={logoBranca}
                  alt=""
                  width={40}
                  height={40}
                  className="minimal:max-sm:size-8 hidden size-10 object-contain dark:block"
                />
              </>
            )}
            <span>{brandName}</span>
          </Link>
          <div className="minimal:max-sm:hidden flex items-center gap-2">
            <span
              className="text-muted-foreground hidden text-base sm:inline"
              aria-label="Usuário conectado"
            >
              {displayName}
            </span>
            {mostrarSwitcher ? <AppSwitcher /> : null}
            <LogoutButton />
          </div>
        </div>
        <AppNav />
      </header>
      <main className="minimal:max-sm:py-4 minimal:max-sm:pb-24 mx-auto w-full max-w-5xl flex-1 px-4 py-8">
        {children}
      </main>
      <BottomNav
        displayName={displayName ?? ""}
        mostrarSwitcher={mostrarSwitcher}
      />
      <ThemeSync theme={theme} />
      {uiMode === null ? <ModoChooser /> : null}
      <Toaster />
      <PersonalizationTip isPersonalized={isPersonalized} />
    </div>
  );
}
