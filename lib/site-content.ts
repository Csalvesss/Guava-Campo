/**
 * Textos e contatos do site público.
 *
 * WhatsApp, telefone e endereço vêm de variáveis do Netlify, para o
 * sindicato trocar sem mexer no código. Enquanto não forem informados,
 * o site não mostra número nenhum (nunca um número de exemplo).
 *
 *   NEXT_PUBLIC_SINDICATO_WHATSAPP  ex.: 5512999999999 (com 55 e DDD)
 *   NEXT_PUBLIC_SINDICATO_TELEFONE  ex.: (12) 3333-3333
 *   NEXT_PUBLIC_SINDICATO_ENDERECO  ex.: Rua ..., 100 · Centro · São José dos Campos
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
  mensagem = "Olá! Vim pelo site dos cursos do SENAR e preciso de ajuda.",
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
    texto: "Veja a data, o lugar e quantas vagas ainda têm.",
  },
  {
    titulo: "Preencha seus dados",
    texto: "Nome, CPF, data de nascimento e WhatsApp. Não precisa de senha.",
  },
  {
    titulo: "Receba a confirmação",
    texto: "O sindicato confirma sua vaga pelo WhatsApp e passa os detalhes da turma.",
  },
];

export const faq: { pergunta: string; resposta: string }[] = [
  {
    pergunta: "Quanto custa?",
    resposta:
      "Nada. Os cursos do SENAR-SP são gratuitos para quem trabalha no campo e para a família. O sindicato organiza as turmas aqui em São José dos Campos.",
  },
  {
    pergunta: "Quem pode fazer os cursos?",
    resposta:
      "Produtor rural, trabalhador rural e familiares deles. Na inscrição você marca em qual desses grupos se encaixa.",
  },
  {
    pergunta: "Preciso criar conta ou senha?",
    resposta:
      "Não. Você só informa nome, CPF, data de nascimento e WhatsApp. Para ver suas inscrições depois, basta o CPF e a data de nascimento.",
  },
  {
    pergunta: "Como sei se minha vaga foi confirmada?",
    resposta:
      "O sindicato avisa pelo WhatsApp. Você também pode ver a situação a qualquer hora em “Minhas inscrições”.",
  },
  {
    pergunta: "Preciso ir em todas as aulas?",
    resposta:
      "Sim. Para receber o certificado do SENAR é preciso estar presente em todos os períodos do curso, de manhã e de tarde.",
  },
  {
    pergunta: "Como recebo o certificado?",
    resposta:
      "Quando o certificado fica pronto, ele aparece em “Minhas inscrições” para baixar no celular. O sindicato também avisa.",
  },
  {
    pergunta: "Posso fazer o mesmo curso de novo?",
    resposta:
      "Não. Cada pessoa faz o mesmo curso uma vez só. Também não dá para se inscrever em duas turmas com aula no mesmo dia.",
  },
  {
    pergunta: "Não consigo me inscrever pelo celular. E agora?",
    resposta:
      "Sem problema. Fale com o sindicato pelo WhatsApp ou vá até a sede: a equipe faz a inscrição para você.",
  },
];
