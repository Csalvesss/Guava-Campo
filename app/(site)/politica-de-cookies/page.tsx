import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage, type LegalSection } from "@/components/legal/legal-page";
import { CookieSettingsButton } from "@/components/privacy/cookie-settings-button";
import { contato } from "@/lib/site-content";

export const metadata: Metadata = {
  title: "Política de Cookies",
  description:
    "Cookies e tecnologias de armazenamento utilizados neste site, suas finalidades, prazos de retenção e como gerenciar o consentimento.",
};

type Item = {
  nome: string;
  tipo: "Necessário" | "Opcional";
  finalidade: string;
  tecnologia: string;
  prazo: string;
};

const itens: Item[] = [
  {
    nome: "Acesso às inscrições",
    tipo: "Necessário",
    finalidade:
      "Código de acesso assinado digitalmente que permite consultar as inscrições neste dispositivo sem informar novamente o CPF. Não contém CPF nem data de nascimento.",
    tecnologia: "Armazenamento local do navegador (localStorage): guava-campo-aluno-token-v1",
    prazo: "Até 180 dias, ou até o acesso ser encerrado em “Minhas inscrições”.",
  },
  {
    nome: "Preferências de cookies",
    tipo: "Necessário",
    finalidade: "Registra a decisão sobre a medição de audiência e a versão desta política em que ela foi tomada.",
    tecnologia: "Armazenamento local do navegador (localStorage): guava-campo-cookie-consent-v1",
    prazo: "12 meses, ou até a atualização desta política.",
  },
  {
    nome: "Autenticação da equipe",
    tipo: "Necessário",
    finalidade:
      "Mantém a sessão dos colaboradores do Sindicato Rural na área restrita. Não é utilizado por participantes dos cursos.",
    tecnologia: "Firebase Authentication (Google), armazenado em IndexedDB",
    prazo: "Até o encerramento da sessão.",
  },
  {
    nome: "Medição de audiência",
    tipo: "Opcional",
    finalidade:
      "Gera estatísticas agregadas de visitas e de páginas acessadas. Os recursos de publicidade permanecem desativados.",
    tecnologia: "Google Analytics 4: cookies _ga e _ga_<ID>",
    prazo: "Até 2 anos. Ativado somente mediante consentimento.",
  },
];

const sections: LegalSection[] = [
  {
    id: "definicoes",
    title: "Definições",
    content: (
      <p>
        Cookies são pequenos arquivos de texto gravados pelo navegador no dispositivo do usuário. Este site também utiliza
        tecnologias de armazenamento local do navegador (localStorage e IndexedDB), que têm finalidade equivalente e são
        tratadas nesta política da mesma forma que os cookies.
      </p>
    ),
  },
  {
    id: "cookies-utilizados",
    title: "Cookies utilizados",
    content: (
      <>
        <p>
          Os itens estritamente necessários são indispensáveis ao funcionamento do site e não dependem de consentimento. A
          medição de audiência é opcional e somente é ativada com a sua autorização.
        </p>
        <dl className="divide-y divide-line border-t border-line">
          {itens.map((item) => (
            <div key={item.nome} className="py-4">
              <dt className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <strong className="text-lg">{item.nome}</strong>
                <span className={`status text-[0.9375rem] ${item.tipo === "Opcional" ? "text-accent-700" : "text-brand-700"}`}>
                  {item.tipo}
                </span>
              </dt>
              <dd className="mt-1">{item.finalidade}</dd>
              <dd className="mt-1 text-[0.9375rem] text-ink-3">{item.tecnologia}</dd>
              <dd className="text-[0.9375rem] text-ink-3">Prazo: {item.prazo}</dd>
            </div>
          ))}
        </dl>
      </>
    ),
  },
  {
    id: "gerenciamento",
    title: "Gerenciamento do consentimento",
    content: (
      <>
        <p>
          O consentimento para a medição de audiência pode ser alterado ou revogado a qualquer momento. A recusa não afeta o
          uso de nenhuma funcionalidade do site.
        </p>
        <CookieSettingsButton className="btn btn-secondary" />
        <p>
          Os dados armazenados também podem ser excluídos pelas configurações do navegador. Nesse caso, será necessário
          informar novamente o CPF e a data de nascimento para consultar as inscrições.
        </p>
      </>
    ),
  },
  {
    id: "informacoes",
    title: "Informações adicionais",
    content: (
      <>
        <p>
          Dúvidas sobre esta política podem ser encaminhadas ao {contato.nome} pelo e-mail{" "}
          <a href={`mailto:${contato.email}`}>{contato.email}</a>.
        </p>
        <p>
          Consulte também a <Link href="/politica-de-privacidade">Política de Privacidade</Link> e o{" "}
          <a
            href="https://www.gov.br/anpd/pt-br/centrais-de-conteudo/materiais-educativos-e-publicacoes/guia-orientativo-cookies-e-protecao-de-dados-pessoais.pdf"
            target="_blank"
            rel="noopener noreferrer"
          >
            Guia Orientativo sobre Cookies e Proteção de Dados Pessoais da ANPD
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
      description="Cookies e tecnologias de armazenamento utilizados neste site, suas finalidades, prazos de retenção e como gerenciar o consentimento."
      updatedAt="7 de dezembro de 2026"
      sections={sections}
    />
  );
}
