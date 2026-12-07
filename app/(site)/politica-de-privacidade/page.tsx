import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage, type LegalSection } from "@/components/legal/legal-page";
import { contato, linkWhatsappSindicato } from "@/lib/site-content";

export const metadata: Metadata = {
  title: "Política de Privacidade",
  description:
    "Tratamento dos dados pessoais dos participantes dos cursos do SENAR-SP organizados pelo Sindicato Rural de São José dos Campos.",
};

/** Canais de atendimento ao titular: e-mail, WhatsApp e telefone, conforme estiverem configurados. */
function CanaisDeAtendimento() {
  const zap = linkWhatsappSindicato("Olá! Gostaria de informações sobre o tratamento dos meus dados pessoais.");
  const canais = [
    <>
      pelo e-mail <a href={`mailto:${contato.email}`}>{contato.email}</a>
    </>,
    zap ? (
      <>
        pelo{" "}
        <a href={zap} target="_blank" rel="noopener noreferrer">
          WhatsApp do Sindicato
        </a>
      </>
    ) : null,
    contato.telefone ? <>pelo telefone {contato.telefone}</> : null,
  ].filter(Boolean);

  return (
    <>
      {canais.map((canal, i) => (
        <span key={i}>
          {i === 0 ? "" : i === canais.length - 1 ? " ou " : ", "}
          {canal}
        </span>
      ))}
    </>
  );
}

const sections: LegalSection[] = [
  {
    id: "controlador",
    title: "Controlador dos dados",
    content: (
      <>
        <p>
          O <strong>{contato.nome}</strong> é o controlador dos dados pessoais tratados neste site, nos termos da Lei nº
          13.709/2018 (Lei Geral de Proteção de Dados Pessoais, LGPD). O Sindicato organiza, em São José dos Campos, as
          turmas dos cursos do SENAR-SP (Serviço Nacional de Aprendizagem Rural, Administração Regional do Estado de São
          Paulo).
        </p>
        <p>
          Solicitações e dúvidas sobre o tratamento de dados pessoais podem ser encaminhadas <CanaisDeAtendimento />.
        </p>
      </>
    ),
  },
  {
    id: "dados",
    title: "Dados coletados",
    content: (
      <>
        <p>Na inscrição, são coletados os dados exigidos pelo SENAR-SP para o cadastro do participante:</p>
        <ul>
          <li>nome completo, CPF e data de nascimento;</li>
          <li>telefone para contato (WhatsApp);</li>
          <li>categoria (produtor rural, trabalhador rural ou familiar) e município de residência.</li>
        </ul>
        <p>
          Ao longo do curso, são registrados a turma, a situação da inscrição, a frequência em cada período e os dados do
          certificado. A equipe do Sindicato também pode registrar informações complementares exigidas pelo SENAR-SP, como
          e-mail, propriedade, atividade principal e condição de associado.
        </p>
        <p>
          Para a prevenção de fraudes e abusos, o endereço IP de acesso é processado na forma de código criptográfico
          irreversível (hash), utilizado exclusivamente para limitar tentativas repetidas e excluído automaticamente ao fim
          do período de controle.
        </p>
      </>
    ),
  },
  {
    id: "finalidades",
    title: "Finalidades e bases legais",
    content: (
      <>
        <p>Os dados pessoais são tratados para:</p>
        <ul>
          <li>realizar a inscrição e organizar as turmas;</li>
          <li>cadastrar o participante no sistema do SENAR-SP, requisito para a realização do curso;</li>
          <li>comunicar, pelo WhatsApp, a confirmação da vaga, as orientações das aulas e a emissão do certificado;</li>
          <li>controlar a frequência e viabilizar a emissão do certificado;</li>
          <li>prestar contas de cada turma ao SENAR-SP.</li>
        </ul>
        <p>
          O tratamento se fundamenta na execução de procedimentos relacionados à participação no curso, a pedido do titular
          (art. 7º, V, da LGPD), e no legítimo interesse do Sindicato na prestação de contas ao SENAR-SP e na segurança do
          site (art. 7º, IX). A medição de audiência depende de consentimento (art. 7º, I), registrado no aviso de cookies.
        </p>
      </>
    ),
  },
  {
    id: "compartilhamento",
    title: "Compartilhamento",
    content: (
      <>
        <ul>
          <li>
            <strong>SENAR-SP:</strong> recebe os dados cadastrais, a lista de frequência e as informações para emissão do
            certificado de cada turma.
          </li>
          <li>
            <strong>Instrutor do curso:</strong> tem acesso ao nome e à frequência dos participantes da turma.
          </li>
          <li>
            <strong>Operadores de tecnologia:</strong> Netlify (hospedagem do site) e Google (banco de dados, autenticação
            da equipe e, mediante consentimento, medição de audiência). Esses fornecedores podem armazenar dados fora do
            Brasil, observadas as salvaguardas exigidas pela LGPD para a transferência internacional de dados.
          </li>
        </ul>
        <p>
          Os dados poderão ser fornecidos a autoridades públicas mediante requisição legal. O Sindicato{" "}
          <strong>não comercializa</strong> dados pessoais.
        </p>
      </>
    ),
  },
  {
    id: "dispositivo",
    title: "Armazenamento no dispositivo",
    content: (
      <>
        <p>
          Após uma inscrição ou consulta, o site armazena no navegador um código de acesso assinado digitalmente, válido por
          até 180 dias, que permite consultar as inscrições sem informar novamente o CPF. O código não contém CPF nem data
          de nascimento.
        </p>
        <p>
          Em dispositivos compartilhados, recomenda-se encerrar o acesso em{" "}
          <Link href="/minhas-inscricoes">Minhas inscrições</Link>, pela opção “Encerrar acesso”. Os detalhes técnicos estão
          na <Link href="/politica-de-cookies">Política de Cookies</Link>.
        </p>
      </>
    ),
  },
  {
    id: "retencao",
    title: "Prazo de retenção",
    content: (
      <p>
        Os dados são mantidos pelo período necessário à realização dos cursos, à comprovação dos certificados e à prestação
        de contas ao SENAR-SP, bem como pelos prazos legais aplicáveis. Encerrados esses prazos, os dados são eliminados ou
        anonimizados.
      </p>
    ),
  },
  {
    id: "seguranca",
    title: "Medidas de segurança",
    content: (
      <ul>
        <li>acesso à área de gestão restrito à equipe autorizada do Sindicato, mediante autenticação com conta Google;</li>
        <li>comunicação criptografada (HTTPS) em todas as páginas;</li>
        <li>
          consulta de inscrições condicionada à informação de CPF e data de nascimento, com bloqueio de tentativas
          repetidas;
        </li>
        <li>nenhum dado pessoal é exibido nas páginas públicas do site.</li>
      </ul>
    ),
  },
  {
    id: "direitos",
    title: "Direitos do titular",
    content: (
      <>
        <p>Nos termos do art. 18 da LGPD, o titular pode solicitar, a qualquer momento, entre outros direitos:</p>
        <ul>
          <li>a confirmação da existência de tratamento e o acesso aos dados;</li>
          <li>a correção de dados incompletos, inexatos ou desatualizados;</li>
          <li>a informação sobre as entidades com as quais os dados foram compartilhados;</li>
          <li>a eliminação de dados desnecessários ou cuja guarda não seja exigida por lei;</li>
          <li>a revogação do consentimento para a medição de audiência.</li>
        </ul>
        <p>
          As solicitações podem ser feitas <CanaisDeAtendimento />. Para proteger o cadastro, poderá ser solicitada a
          confirmação da identidade do titular.
        </p>
      </>
    ),
  },
  {
    id: "decisoes-automatizadas",
    title: "Verificações automáticas",
    content: (
      <p>
        O sistema verifica automaticamente regras do SENAR-SP, como a vedação de repetir um curso já concluído e de
        participar de duas turmas com aulas no mesmo dia. Caso uma inscrição seja recusada por essas regras, o titular pode
        solicitar a revisão da decisão pela equipe do Sindicato (art. 20 da LGPD).
      </p>
    ),
  },
  {
    id: "adolescentes",
    title: "Participantes menores de 18 anos",
    content: (
      <p>
        Quando um curso admitir participantes menores de 18 anos, o tratamento dos dados observará o melhor interesse do
        adolescente, conforme o art. 14 da LGPD, e o Sindicato poderá solicitar a participação do responsável legal.
      </p>
    ),
  },
  {
    id: "atualizacoes",
    title: "Atualizações desta política",
    content: (
      <>
        <p>
          Esta política pode ser atualizada periodicamente. A data da versão vigente é indicada no início da página, e a
          versão aceita pelo participante é registrada junto à inscrição.
        </p>
        <p>
          Mais informações:{" "}
          <a
            href="https://www.gov.br/anpd/pt-br/assuntos/titular-de-dados-1/direito-dos-titulares"
            target="_blank"
            rel="noopener noreferrer"
          >
            direitos dos titulares, segundo a ANPD
          </a>
          , e{" "}
          <a
            href="https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709compilado.htm"
            target="_blank"
            rel="noopener noreferrer"
          >
            texto da Lei nº 13.709/2018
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
      description="Tratamento dos dados pessoais dos participantes dos cursos do SENAR-SP organizados pelo Sindicato Rural de São José dos Campos."
      updatedAt="7 de dezembro de 2026"
      sections={sections}
    />
  );
}
