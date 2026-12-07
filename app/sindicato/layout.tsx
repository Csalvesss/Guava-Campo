import type { Metadata } from "next";
import { PainelProvider } from "@/components/painel/contexto";
import { Estrutura } from "@/components/painel/estrutura";
import { modoDoSistema } from "@/lib/server/config";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { default: "Painel do sindicato", template: "%s · Painel do sindicato" },
  description: "Turmas, inscrições, presença, certificados e prestação de contas ao SENAR-SP.",
  robots: { index: false, follow: false },
};

export default function LayoutDoPainel({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <PainelProvider modo={modoDoSistema()}>
      <Estrutura>{children}</Estrutura>
    </PainelProvider>
  );
}
