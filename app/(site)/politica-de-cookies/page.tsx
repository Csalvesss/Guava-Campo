import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage, type LegalSection } from "@/components/legal/legal-page";
import { CookieSettingsButton } from "@/components/privacy/cookie-settings-button";
import { contato } from "@/lib/site-content";

export const metadata: Metadata = {
  title: "Política de Cookies",
  description: "O que o site dos cursos guarda no seu aparelho e como mudar a sua escolha.",
};

type Item = { nome: string; tipo: "Necessário" | "Opcional"; para: string; tempo: string };

const itens: Item[] = [
  {
    nome: "Acesso às suas inscrições",
    tipo: "Necessário",
    para: "Guarda um código para você ver suas inscrições sem digitar o CPF de novo. Fica salvo como guava-campo-aluno-token-v1.",
    tempo: "Até 180 dias, ou até você tocar em “Sair deste celular”.",
  },
  {
    nome: "Sua escolha sobre cookies",
    tipo: "Necessário",
    para: "Lembra se você aceitou ou não a contagem de visitas. Fica salvo como guava-campo-cookie-consent-v1.",
    tempo: "Até 12 meses, ou até esta política mudar.",
  },
  {
    nome: "Entrada da equipe do sindicato",
    tipo: "Necessário",
    para: "Só para quem trabalha no sindicato e entra na área da equipe com a conta Google (Firebase Authentication).",
    tempo: "Até a pessoa sair da área da equipe.",
  },
  {
    nome: "Contagem de visitas",
    tipo: "Opcional",
    para: "Conta as visitas e as páginas mais vistas, sem saber quem é você (Google Analytics). Usa cookies como _ga.",
    tempo: "Até 2 anos. Só funciona se você deixar.",
  },
];

const sections: LegalSection[] = [
  {
    id: "o-que-e",
    title: "O que são cookies",
    content: (
      <p>
        Cookies são pequenas informações que o site guarda no seu celular ou computador. Este site também usa o
        armazenamento do navegador, que funciona do mesmo jeito.
      </p>
    ),
  },
  {
    id: "o-que-guardamos",
    title: "O que este site guarda",
    content: (
      <>
        <p>Os itens necessários fazem o site funcionar e não podem ser desligados. O opcional só liga se você deixar.</p>
        <dl className="divide-y divide-line border-t border-line">
          {itens.map((item) => (
            <div key={item.nome} className="py-4">
              <dt className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <strong className="text-lg">{item.nome}</strong>
                <span className={`status text-[0.9375rem] ${item.tipo === "Opcional" ? "text-accent-700" : "text-brand-700"}`}>
                  {item.tipo}
                </span>
              </dt>
              <dd className="mt-1">{item.para}</dd>
              <dd className="mt-1 text-[0.9375rem] text-ink-3">{item.tempo}</dd>
            </div>
          ))}
        </dl>
      </>
    ),
  },
  {
    id: "mudar",
    title: "Como mudar a sua escolha",
    content: (
      <>
        <p>Você pode mudar a qualquer momento. Recusar a contagem de visitas não atrapalha nada no site.</p>
        <CookieSettingsButton className="btn btn-secondary" />
        <p>
          Também dá para apagar tudo nas configurações do navegador. Nesse caso, para ver suas inscrições, você vai precisar
          digitar o CPF e a data de nascimento de novo.
        </p>
      </>
    ),
  },
  {
    id: "contato",
    title: "Dúvidas",
    content: (
      <>
        <p>
          Fale com o {contato.nome} pelo e-mail <a href={`mailto:${contato.email}`}>{contato.email}</a>.
        </p>
        <p>
          Veja também a <Link href="/politica-de-privacidade">Política de Privacidade</Link> e o{" "}
          <a
            href="https://www.gov.br/anpd/pt-br/centrais-de-conteudo/materiais-educativos-e-publicacoes/guia-orientativo-cookies-e-protecao-de-dados-pessoais.pdf"
            target="_blank"
            rel="noopener noreferrer"
          >
            guia de cookies da ANPD
          </a>
          .
        </p>
      </>
    ),
  },
];

export default function PoliticaDeCookies() {
  return (
    <LegalPage
      title="Política de Cookies"
      description="O que o site guarda no seu aparelho, para que serve e como mudar a sua escolha."
      updatedAt="7 de dezembro de 2026"
      sections={sections}
    />
  );
}
