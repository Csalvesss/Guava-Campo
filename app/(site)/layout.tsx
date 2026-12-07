import { AjudaFlutuante } from "@/components/site/ajuda-flutuante";
import { AvisoModo } from "@/components/site/aviso-modo";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { modoDoSistema } from "@/lib/server/config";

export default function SiteLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <>
      <a
        href="#conteudo"
        className="sr-only z-50 rounded-lg bg-white px-4 py-3 font-bold text-brand-800 focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Pular para o conteúdo
      </a>
      <AvisoModo modo={modoDoSistema()} />
      <SiteHeader />
      <main id="conteudo">{children}</main>
      <SiteFooter />
      <AjudaFlutuante />
    </>
  );
}
