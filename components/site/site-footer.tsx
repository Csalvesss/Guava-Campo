import Image from "next/image";
import Link from "next/link";
import { Clock, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { CookieSettingsButton } from "@/components/privacy/cookie-settings-button";
import { Brand } from "@/components/ui/brand";
import { contato, linkWhatsappSindicato } from "@/lib/site-content";

export function SiteFooter() {
  const zap = linkWhatsappSindicato();

  return (
    <footer id="contato" className="bg-brand-950 text-brand-50">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.3fr_1fr_0.9fr]">
        <div>
          <Brand tom="claro" />
          <p className="mt-5 max-w-sm leading-relaxed text-brand-100">
            Cursos gratuitos do SENAR-SP para produtores, trabalhadores rurais e suas famílias, em São José dos Campos.
          </p>
          <div className="mt-6 flex items-center gap-3">
            <span className="grid size-14 place-items-center rounded-xl bg-white p-1.5">
              <Image src="/logo-senar-sp.png" alt="SENAR São Paulo" width={80} height={80} className="size-full object-contain" />
            </span>
            <p className="max-w-[14rem] text-sm leading-snug text-brand-100">
              Cursos promovidos pelo <span className="whitespace-nowrap">SENAR-SP</span>, integrante do Sistema FAESP.
            </p>
          </div>
        </div>

        <div>
          <h2 className="text-lg font-bold text-white">Atendimento</h2>
          <ul className="mt-4 space-y-3">
            {zap ? (
              <li>
                <a href={zap} target="_blank" rel="noopener noreferrer" className="flex items-start gap-3 hover:text-white">
                  <MessageCircle className="mt-0.5 size-5 shrink-0 text-accent-300" aria-hidden />
                  <span>WhatsApp</span>
                </a>
              </li>
            ) : null}
            {contato.telefone ? (
              <li>
                <a href={`tel:${contato.telefone.replace(/\D/g, "")}`} className="flex items-start gap-3 hover:text-white">
                  <Phone className="mt-0.5 size-5 shrink-0 text-accent-300" aria-hidden />
                  <span>{contato.telefone}</span>
                </a>
              </li>
            ) : null}
            <li>
              <a href={`mailto:${contato.email}`} className="flex items-start gap-3 break-all hover:text-white">
                <Mail className="mt-0.5 size-5 shrink-0 text-accent-300" aria-hidden />
                <span>{contato.email}</span>
              </a>
            </li>
            <li className="flex items-start gap-3">
              <MapPin className="mt-0.5 size-5 shrink-0 text-accent-300" aria-hidden />
              <span>{contato.endereco ?? contato.cidade}</span>
            </li>
            <li className="flex items-start gap-3">
              <Clock className="mt-0.5 size-5 shrink-0 text-accent-300" aria-hidden />
              <span>{contato.horario}</span>
            </li>
          </ul>
        </div>

        <div>
          <h2 className="text-lg font-bold text-white">Navegação</h2>
          <ul className="mt-4 space-y-3">
            <li><Link href="/#cursos" className="hover:text-white">Cursos abertos</Link></li>
            <li><Link href="/minhas-inscricoes" className="hover:text-white">Minhas inscrições</Link></li>
            <li><Link href="/politica-de-privacidade" className="hover:text-white">Política de Privacidade</Link></li>
            <li><Link href="/politica-de-cookies" className="hover:text-white">Política de Cookies</Link></li>
            <li><CookieSettingsButton /></li>
            <li><Link href="/sindicato" className="hover:text-white">Área restrita</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        {/* Espaço embaixo para a barra/botão de ajuda não cobrir o texto. */}
        <p className="mx-auto max-w-6xl px-4 pt-5 pb-20 text-sm text-brand-200 sm:px-6 sm:pb-24">
          © {new Date().getFullYear()} {contato.nome}
        </p>
      </div>
    </footer>
  );
}
