import { MessageCircle } from "lucide-react";
import { linkWhatsappSindicato } from "@/lib/site-content";

/**
 * Ajuda sempre à mão. No celular é uma barra fina fixa embaixo (não cobre os
 * botões da página); no computador, um botão redondo no canto.
 * Abre o WhatsApp do sindicato; sem número configurado, leva aos contatos.
 */
export function AjudaFlutuante({ mensagem }: { mensagem?: string }) {
  const zap = linkWhatsappSindicato(mensagem);
  const externo = zap ? ({ target: "_blank", rel: "noopener noreferrer" } as const) : {};
  const href = zap ?? "#contato";

  return (
    <>
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white/95 px-4 py-2 backdrop-blur sm:hidden">
        <a href={href} {...externo} className="btn btn-zap min-h-11 w-full">
          <MessageCircle className="size-5" aria-hidden />
          {zap ? "Atendimento pelo WhatsApp" : "Canais de atendimento"}
        </a>
      </div>
      <a
        href={href}
        {...externo}
        className="btn btn-zap fixed right-6 bottom-6 z-30 hidden rounded-full pr-5 pl-4 shadow-[var(--shadow-pop)] sm:inline-flex"
        aria-label={zap ? "Atendimento pelo WhatsApp do Sindicato Rural" : "Canais de atendimento do Sindicato Rural"}
      >
        <MessageCircle className="size-6" aria-hidden />
        Atendimento
      </a>
    </>
  );
}
