import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage, type LegalSection } from "@/components/legal/legal-page";
import { contato, linkWhatsappSindicato } from "@/lib/site-content";

export const metadata: Metadata = {
  title: "Política de Privacidade",
  description: "Como o Sindicato Rural de São José dos Campos usa e protege os dados de quem se inscreve nos cursos do SENAR-SP.",
};

function FaleConosco() {
  const zap = linkWhatsappSindicato("Olá! Tenho uma pergunta sobre os meus dados no site dos cursos.");
  return (
    <>
      pelo e-mail <a href={`mailto:${contato.email}`}>{contato.email}</a>
      {zap ? (
        <>
          {" "}
          ou pelo{" "}
          <a href={zap} target="_blank" rel="noopener noreferrer">
            WhatsApp do sindicato
          </a>
        </>
      ) : null}
      {contato.telefone ? <>, ou ligue para {contato.telefone}</> : null}
    </>
  );
}

const sections: LegalSection[] = [
  {
    id: "quem",
    title: "Quem cuida dos seus dados",
    content: (
      <>
        <p>
          Quem cuida dos dados deste site é o <strong>{contato.nome}</strong>. O sindicato organiza, na cidade, os cursos do
          SENAR-SP (Serviço Nacional de Aprendizagem Rural, do Sistema FAESP).
        </p>
        <p>
          Para qualquer dúvida sobre os seus dados, fale com a gente <FaleConosco />.
        </p>
      </>
    ),
  },
  {
    id: "dados",
    title: "Quais dados pedimos",
    content: (
      <>
        <p>Na inscrição, pedimos só o que o SENAR-SP exige para você fazer o curso:</p>
        <ul>
          <li>nome completo, CPF e data de nascimento;</li>
          <li>número de WhatsApp;</li>
          <li>se você é produtor, trabalhador ou familiar, e a cidade onde mora.</li>
        </ul>
        <p>
          Depois, registramos a turma, a situação da inscrição, a sua presença em cada aula e o certificado. A equipe do
          sindicato também pode anotar outros dados que o SENAR-SP pedir para o cadastro, como e-mail, propriedade, atividade
          principal e se você é associado.
        </p>
        <p>
          Para evitar abusos, o site também usa o endereço de internet do aparelho de forma embaralhada, que não dá para
          desfazer, e apaga essa informação pouco tempo depois.
        </p>
      </>
    ),
  },
  {
    id: "para-que",
    title: "Para que usamos",
    content: (
      <>
        <ul>
          <li>fazer a sua inscrição e montar as turmas;</li>
          <li>cadastrar você no sistema do SENAR-SP, sem o que o curso não acontece;</li>
          <li>falar com você pelo WhatsApp sobre a vaga, as aulas e o certificado;</li>
          <li>controlar a presença e emitir o certificado;</li>
          <li>prestar contas ao SENAR-SP de cada turma.</li>
        </ul>
        <p>
          Usamos esses dados porque você pediu para fazer o curso, porque o sindicato precisa prestar contas ao SENAR-SP e
          para manter o site seguro. A contagem de visitas só acontece se você deixar, no aviso de cookies.
        </p>
      </>
    ),
  },
  {
    id: "quem-ve",
    title: "Quem mais vê os seus dados",
    content: (
      <>
        <ul>
          <li>
            <strong>SENAR-SP:</strong> recebe o cadastro, a lista de presença e os dados do certificado de cada turma.
          </li>
          <li>
            <strong>Instrutor do curso:</strong> vê o seu nome e a sua presença.
          </li>
          <li>
            <strong>Empresas de tecnologia que fazem o site funcionar:</strong> Netlify (hospedagem do site) e Google
            (banco de dados, entrada da equipe do sindicato e, se você deixar, a contagem de visitas). Elas podem guardar os
            dados fora do Brasil, com as proteções que a Lei Geral de Proteção de Dados (LGPD) exige.
          </li>
        </ul>
        <p>
          Os dados também podem ser entregues a autoridades quando a lei mandar. O sindicato <strong>não vende</strong> os
          seus dados.
        </p>
      </>
    ),
  },
  {
    id: "celular",
    title: "O que fica no seu celular",
    content: (
      <>
        <p>
          Quando você se inscreve ou consulta suas inscrições, o site guarda no seu celular um código de acesso. Assim, nas
          próximas vezes, você vê suas inscrições sem digitar o CPF de novo. O código vale por até 180 dias.
        </p>
        <p>
          Se o celular for de outra pessoa, abra <Link href="/minhas-inscricoes">Minhas inscrições</Link> e toque em
          “Sair deste celular”. Os detalhes estão na <Link href="/politica-de-cookies">Política de Cookies</Link>.
        </p>
      </>
    ),
  },
  {
    id: "tempo",
    title: "Por quanto tempo guardamos",
    content: (
      <p>
        Guardamos os dados enquanto forem necessários para os cursos, para comprovar os certificados e para a prestação de
        contas ao SENAR-SP, e pelos prazos que a lei exigir. Depois disso, os dados são apagados ou ficam sem identificar
        ninguém.
      </p>
    ),
  },
  {
    id: "protecao",
    title: "Como protegemos",
    content: (
      <ul>
        <li>só a equipe autorizada do sindicato entra na área de gestão, com a conta Google de cada pessoa;</li>
        <li>o site usa conexão segura;</li>
        <li>para ver suas inscrições é preciso informar o CPF e a data de nascimento, e o site bloqueia tentativas repetidas;</li>
        <li>nenhum dado pessoal aparece na parte aberta do site.</li>
      </ul>
    ),
  },
  {
    id: "direitos",
    title: "Seus direitos",
    content: (
      <>
        <p>Pela LGPD, você pode pedir a qualquer momento para:</p>
        <ul>
          <li>saber se temos dados seus e receber uma cópia;</li>
          <li>corrigir dados errados ou desatualizados;</li>
          <li>saber com quem os dados foram compartilhados;</li>
          <li>apagar dados que não sejam mais necessários ou que a lei não obrigue a guardar;</li>
          <li>retirar a permissão da contagem de visitas.</li>
        </ul>
        <p>
          Para pedir, fale com a gente <FaleConosco />. Podemos pedir uma confirmação de que é você mesmo, para proteger o
          seu cadastro.
        </p>
      </>
    ),
  },
  {
    id: "regras",
    title: "Regras automáticas",
    content: (
      <p>
        O site confere sozinho algumas regras do SENAR-SP, como não fazer o mesmo curso duas vezes e não estar em duas turmas
        no mesmo dia. Se uma inscrição for recusada por essas regras e você achar que está errado, peça para a equipe do
        sindicato conferir.
      </p>
    ),
  },
  {
    id: "menores",
    title: "Menores de 18 anos",
    content: (
      <p>
        Alguns cursos aceitam jovens a partir de 14 anos. Nesses casos, os dados são usados sempre pensando no melhor para o
        jovem, e o sindicato pode pedir a participação do pai, da mãe ou do responsável.
      </p>
    ),
  },
  {
    id: "mudancas",
    title: "Mudanças nesta política",
    content: (
      <>
        <p>
          Quando esta política mudar, a data no alto da página também muda. A versão que você aceitou fica registrada junto
          com a sua inscrição.
        </p>
        <p>
          Quer saber mais sobre a LGPD? Veja os{" "}
          <a
            href="https://www.gov.br/anpd/pt-br/assuntos/titular-de-dados-1/direito-dos-titulares"
            target="_blank"
            rel="noopener noreferrer"
          >
            direitos explicados pela ANPD
          </a>{" "}
          e o{" "}
          <a
            href="https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709compilado.htm"
            target="_blank"
            rel="noopener noreferrer"
          >
            texto da lei
          </a>
          .
        </p>
      </>
    ),
  },
];

export default function PoliticaDePrivacidade() {
  return (
    <LegalPage
      title="Política de Privacidade"
      description="Como o sindicato usa e protege os dados de quem se inscreve nos cursos do SENAR-SP."
      updatedAt="7 de dezembro de 2026"
      sections={sections}
    />
  );
}
