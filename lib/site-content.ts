/**
 * Textos e contatos do site público.
 *
 * WhatsApp, telefone e endereço vêm de variáveis do Netlify, para o
 * sindicato trocar sem mexer no código. Enquanto não forem informados,
 * o site não mostra número nenhum (nunca um número de exemplo).
 *
 *   NEXT_PUBLIC_SINDICATO_WHATSAPP  ex.: 5512999999999 (com 55 e DDD)
 *   NEXT_PUBLIC_SINDICATO_TELEFONE  ex.: (12) 3333-3333
 *   NEXT_PUBLIC_SINDICATO_ENDERECO  ex.: Rua Exemplo, 100, Centro, São José dos Campos
 */

import { linkWhatsapp, somenteDigitos } from "./validation";

const whatsappDigitos = somenteDigitos(process.env.NEXT_PUBLIC_SINDICATO_WHATSAPP ?? "");

export const contato = {
  nome: "Sindicato Rural de São José dos Campos",
  cidade: "São José dos Campos – SP",
  email: "sindicatoruralsjc@gmail.com",
  horario: "Segunda a sexta, das 8h às 17h",
  telefone: process.env.NEXT_PUBLIC_SINDICATO_TELEFONE?.trim() || null,
  endereco: process.env.NEXT_PUBLIC_SINDICATO_ENDERECO?.trim() || null,
  /** Só dígitos, com 55 e DDD. Nulo até o sindicato informar. */
  whatsapp: whatsappDigitos.length >= 12 ? whatsappDigitos : null,
};

/** Link do WhatsApp do sindicato com mensagem pronta, ou null se o número não foi configurado. */
export function linkWhatsappSindicato(
  mensagem = "Olá! Gostaria de informações sobre os cursos do SENAR-SP.",
): string | null {
  return contato.whatsapp ? linkWhatsapp(contato.whatsapp, mensagem) : null;
}

/** Cidades vizinhas para sugerir no campo "Cidade onde mora". */
export const cidadesDaRegiao = [
  "São José dos Campos",
  "Jacareí",
  "Caçapava",
  "Taubaté",
  "Monteiro Lobato",
  "Paraibuna",
  "Jambeiro",
  "Igaratá",
  "Santa Branca",
  "Santo Antônio do Pinhal",
];

export const passos: { titulo: string; texto: string }[] = [
  {
    titulo: "Escolha o curso",
    texto: "Confira datas, horários, local e vagas disponíveis.",
  },
  {
    titulo: "Faça a inscrição",
    texto: "Informe nome completo, CPF, data de nascimento e um telefone com WhatsApp para contato.",
  },
  {
    titulo: "Aguarde a confirmação",
    texto: "O Sindicato Rural confirma a vaga e envia as orientações da turma pelo WhatsApp.",
  },
];

export const faq: { pergunta: string; resposta: string }[] = [
  {
    pergunta: "Os cursos são gratuitos?",
    resposta:
      "Sim. Os cursos do SENAR-SP são gratuitos para produtores rurais, trabalhadores rurais e seus familiares. As turmas em São José dos Campos são organizadas pelo Sindicato Rural.",
  },
  {
    pergunta: "Quem pode participar?",
    resposta:
      "Produtores rurais, trabalhadores rurais e seus familiares. Na inscrição, o participante informa em qual dessas categorias se enquadra.",
  },
  {
    pergunta: "Quais dados são solicitados na inscrição?",
    resposta:
      "Nome completo, CPF, data de nascimento, telefone com WhatsApp, categoria e município de residência. Esses dados são exigidos pelo SENAR-SP para o cadastro do participante.",
  },
  {
    pergunta: "Como sei se a minha vaga foi confirmada?",
    resposta:
      "O Sindicato Rural informa a confirmação pelo WhatsApp. A situação da inscrição também pode ser consultada a qualquer momento em “Minhas inscrições”.",
  },
  {
    pergunta: "A frequência é obrigatória?",
    resposta:
      "Sim. Para receber o certificado do SENAR-SP, é obrigatória a presença em 100% da carga horária, em todos os períodos do curso.",
  },
  {
    pergunta: "Como recebo o certificado?",
    resposta:
      "Após a conclusão do curso e a emissão pelo SENAR-SP, o certificado fica disponível para download em “Minhas inscrições”. O Sindicato Rural também comunica a disponibilidade.",
  },
  {
    pergunta: "Posso repetir um curso?",
    resposta:
      "Não. Cada participante pode realizar o mesmo curso apenas uma vez. Também não é permitida a inscrição em duas turmas com aulas no mesmo dia.",
  },
  {
    pergunta: "É possível fazer a inscrição com o apoio do Sindicato?",
    resposta:
      "Sim. A equipe do Sindicato Rural realiza a inscrição pelo WhatsApp ou presencialmente, na sede, no horário de atendimento.",
  },
];
