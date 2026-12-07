/**
 * Dados FICTÍCIOS para a demonstração. Nomes, CPFs e telefones são
 * inventados; as datas são calculadas a partir de hoje para a demonstração
 * sempre ter turmas abertas, em andamento e concluídas.
 */

import {
  aptoParaCertificado,
  calcularFrequencia,
  gerarEncontros,
  prioridadePorCategoria,
  slugCurso,
} from "@/lib/business-rules";
import { diaLocal, somarDias } from "@/lib/dates";
import type { Aluno, CategoriaAluno, Certificado, Inscricao, InscricaoStatus, Presenca, Turma } from "@/lib/types";
import { completarCpf } from "@/lib/validation";
import { SINDICATO_ID } from "./config";
import type { EstadoMemoria } from "./memory-repo";

/** Aluno de teste para a consulta "Minhas inscrições". */
export const ALUNO_DEMO = {
  cpf: completarCpf("123456789"),
  dataNascimento: "15/03/1972",
};

export function criarEstadoDemonstracao(agora: Date = new Date()): EstadoMemoria {
  const hoje = diaLocal(agora);
  const dia = (n: number) => somarDias(hoje, n);
  const iso = agora.toISOString();
  const ano = hoje.slice(0, 4);

  const turma = (dados: Partial<Turma> & Pick<Turma, "id" | "cursoNome" | "encontros" | "capacidade" | "status">): Turma => ({
    sindicatoId: SINDICATO_ID,
    cursoId: slugCurso(dados.cursoNome),
    tipoCurso: "FPR",
    eixo: null,
    descricao: null,
    cargaHoraria: dados.encontros.reduce((s, e) => s + e.cargaHoraria, 0),
    instrutorNome: null,
    local: "Sede do Sindicato Rural",
    endereco: "Rua Exemplo, 100 · Centro · São José dos Campos",
    mapsUrl: null,
    municipio: "São José dos Campos",
    minParticipantes: 8,
    publicadaNoPortal: true,
    confirmacaoAutomatica: false,
    whatsappGrupoUrl: null,
    supervisorSenar: null,
    numeroOficio: null,
    sicpProjetoId: null,
    numeroProjeto: null,
    prestacaoEnviadaEm: null,
    createdAt: iso,
    updatedAt: iso,
    ...dados,
  });

  const diaInteiro = { horarioManha: "08:00-12:00", horarioTarde: "13:00-17:00" };

  const turmas: Turma[] = [
    turma({
      id: "demo-horta",
      cursoNome: "Horticultura orgânica",
      eixo: "Olericultura",
      descricao: "Produção de hortaliças sem agrotóxicos: preparo do solo, adubação orgânica, controle natural de pragas e venda em feiras.",
      encontros: gerarEncontros({ inicio: dia(12), quantidade: 3, pularFimDeSemana: true, ...diaInteiro }),
      capacidade: 15,
      status: "confirmada",
      instrutorNome: "Instrutor de exemplo",
      whatsappGrupoUrl: "https://chat.whatsapp.com/exemplo-horta",
      numeroProjeto: `1101-${ano}`,
    }),
    turma({
      id: "demo-nr31",
      cursoNome: "NR 31.8 · Aplicação segura de agrotóxicos",
      eixo: "Segurança do trabalho",
      descricao: "Uso correto do EPI, preparo da calda, regulagem do pulverizador e cuidados com a saúde e o meio ambiente.",
      encontros: gerarEncontros({ inicio: dia(19), quantidade: 3, pularFimDeSemana: true, ...diaInteiro }),
      capacidade: 4,
      minParticipantes: 3,
      status: "solicitada",
      local: "Bairro rural do Jaguari",
      endereco: "Estrada Exemplo, km 5 · Jaguari · São José dos Campos",
    }),
    turma({
      id: "demo-ordenha",
      cursoNome: "Ordenha higiênica e qualidade do leite",
      eixo: "Pecuária de leite",
      descricao: "Rotina de ordenha, higiene do úbere, controle de mastite e resfriamento do leite.",
      encontros: gerarEncontros({ inicio: dia(30), quantidade: 2, pularFimDeSemana: true, ...diaInteiro }),
      capacidade: 15,
      status: "mobilizacao",
      confirmacaoAutomatica: true,
      local: "Sítio parceiro em São Francisco Xavier",
      endereco: "Bairro São Francisco Xavier · São José dos Campos",
    }),
    turma({
      id: "demo-conservas",
      cursoNome: "Doces e conservas caseiras",
      tipoCurso: "PromocaoSocial",
      eixo: "Alimentação e renda",
      descricao: "Aproveitamento de frutas e hortaliças da propriedade para fazer doces, geleias e conservas com segurança.",
      encontros: gerarEncontros({ inicio: dia(40), quantidade: 2, pularFimDeSemana: true, horarioManha: "08:00-12:00", horarioTarde: null }),
      capacidade: 20,
      minParticipantes: 10,
      status: "mobilizacao",
      confirmacaoAutomatica: true,
    }),
    turma({
      id: "demo-apicultura",
      cursoNome: "Apicultura básica",
      eixo: "Apicultura",
      descricao: "Manejo de colmeias, equipamentos de proteção e colheita do mel.",
      encontros: gerarEncontros({ inicio: dia(-1), quantidade: 3, pularFimDeSemana: false, ...diaInteiro }),
      capacidade: 12,
      status: "em_andamento",
      numeroProjeto: `1088-${ano}`,
      publicadaNoPortal: false,
    }),
    turma({
      id: "demo-motosserra",
      cursoNome: "Operação segura de motosserra",
      eixo: "Mecanização",
      descricao: "Manutenção, afiação e operação da motosserra com segurança.",
      encontros: gerarEncontros({ inicio: dia(-10), quantidade: 3, pularFimDeSemana: false, ...diaInteiro }),
      capacidade: 10,
      status: "concluida",
      numeroProjeto: `1042-${ano}`,
      publicadaNoPortal: false,
      instrutorNome: "Instrutor de exemplo",
    }),
  ];

  const pessoa = (
    id: string,
    nome: string,
    base: string,
    nascimento: string,
    telefone: string,
    categoria: CategoriaAluno,
    extra: Partial<Aluno> = {},
  ): Aluno => ({
    id,
    sindicatoId: SINDICATO_ID,
    nome,
    cpf: completarCpf(base),
    dataNascimento: nascimento,
    telefone,
    email: null,
    categoria,
    municipio: "São José dos Campos",
    propriedade: null,
    atividadePrincipal: null,
    associado: false,
    cursosConcluidos: [],
    consentimento: { versao: "demonstracao", aceitoEm: iso },
    createdAt: iso,
    updatedAt: iso,
    ...extra,
  });

  const alunos: Aluno[] = [
    pessoa("demo-aluno-maria", "Maria Aparecida dos Santos", "123456789", "1972-03-15", "(12) 98111-0001", "produtor", { propriedade: "Sítio Boa Esperança", atividadePrincipal: "Hortaliças", associado: true }),
    pessoa("demo-aluno-jose", "José Carlos Pereira", "234567891", "1985-07-02", "(12) 98111-0002", "trabalhador"),
    pessoa("demo-aluno-ana", "Ana Lúcia Ferreira", "345678912", "1999-11-20", "(12) 98111-0003", "familiar"),
    pessoa("demo-aluno-antonio", "Antônio Ribeiro da Silva", "456789123", "1964-01-30", "(12) 98111-0004", "produtor", {
      propriedade: "Fazenda Santa Luzia",
      atividadePrincipal: "Gado de leite",
      associado: true,
      cursosConcluidos: [slugCurso("Operação segura de motosserra")],
    }),
    pessoa("demo-aluno-luciana", "Luciana Moraes", "567891234", "1990-05-09", "(12) 98111-0005", "produtor", { atividadePrincipal: "Apicultura" }),
    pessoa("demo-aluno-pedro", "Pedro Henrique Gomes", "678912345", "2001-09-12", "(12) 98111-0006", "trabalhador"),
    pessoa("demo-aluno-rosa", "Rosa Maria Oliveira", "789123456", "1958-12-01", "(12) 98111-0007", "familiar"),
    pessoa("demo-aluno-sebastiao", "Sebastião Alves", "891234567", "1955-04-18", "(12) 98111-0008", "produtor"),
    pessoa("demo-aluno-joana", "Joana Batista", "912345678", "1979-08-25", "(12) 98111-0009", "trabalhador"),
  ];

  const porId = new Map(alunos.map((a) => [a.id, a]));
  const turmaPorId = new Map(turmas.map((t) => [t.id, t]));

  let seq = 0;
  const inscricao = (
    turmaId: string,
    alunoId: string,
    status: InscricaoStatus,
    diasAtras: number,
    extra: Partial<Inscricao> = {},
  ): Inscricao => {
    const aluno = porId.get(alunoId)!;
    const t = turmaPorId.get(turmaId)!;
    seq += 1;
    const presencas = extra.presencas ?? [];
    const percentualFrequencia = calcularFrequencia(t, presencas);
    const base: Inscricao = {
      id: `demo-insc-${seq}`,
      sindicatoId: SINDICATO_ID,
      turmaId,
      cursoId: t.cursoId,
      alunoId,
      alunoNome: aluno.nome,
      cpfSnapshot: aluno.cpf,
      telefoneSnapshot: aluno.telefone,
      categoriaSnapshot: aluno.categoria,
      prioridade: prioridadePorCategoria(aluno.categoria),
      status,
      origem: seq % 3 === 0 ? "sindicato" : "site",
      grupoLiberado: status === "confirmada" || status === "concluida",
      documentacaoOk: status !== "pendente",
      dataInscricao: new Date(agora.getTime() - diasAtras * 86_400_000).toISOString(),
      presencas,
      percentualFrequencia,
      evadido: false,
      aprovadoInstrutor: false,
      aptoCertificado: false,
      certificadoEmitido: false,
      certificadoId: null,
      certificadoCodigoValidacao: null,
      observacao: null,
      updatedAt: iso,
      ...extra,
    };
    base.percentualFrequencia = calcularFrequencia(t, base.presencas);
    base.aptoCertificado = aptoParaCertificado(base);
    return base;
  };

  const presencaTotal = (turmaId: string, dias?: number): Presenca[] =>
    turmaPorId
      .get(turmaId)!
      .encontros.slice(0, dias)
      .map((e) => ({ encontroData: diaLocal(e.data), primeiroPeriodo: true, segundoPeriodo: true }));

  const inscricoes: Inscricao[] = [
    inscricao("demo-horta", "demo-aluno-maria", "pendente", 3),
    inscricao("demo-horta", "demo-aluno-jose", "confirmada", 6),
    inscricao("demo-horta", "demo-aluno-ana", "pendente", 2),
    inscricao("demo-horta", "demo-aluno-joana", "pendente", 1),
    inscricao("demo-nr31", "demo-aluno-pedro", "confirmada", 9),
    inscricao("demo-nr31", "demo-aluno-sebastiao", "pendente", 5),
    inscricao("demo-nr31", "demo-aluno-luciana", "pendente", 4),
    inscricao("demo-nr31", "demo-aluno-antonio", "confirmada", 8),
    inscricao("demo-nr31", "demo-aluno-rosa", "lista_espera", 1),
    inscricao("demo-ordenha", "demo-aluno-maria", "confirmada", 1),
    inscricao("demo-apicultura", "demo-aluno-luciana", "confirmada", 20, { presencas: presencaTotal("demo-apicultura", 1) }),
    inscricao("demo-apicultura", "demo-aluno-rosa", "confirmada", 18, {
      presencas: [{ ...presencaTotal("demo-apicultura", 1)[0], segundoPeriodo: false }],
    }),
    inscricao("demo-motosserra", "demo-aluno-antonio", "concluida", 30, {
      presencas: presencaTotal("demo-motosserra"),
      aprovadoInstrutor: true,
      certificadoEmitido: true,
      certificadoId: "demo-cert-1",
      certificadoCodigoValidacao: `SJC-${ano}-OPE-4821`,
    }),
    inscricao("demo-motosserra", "demo-aluno-pedro", "confirmada", 28, {
      presencas: presencaTotal("demo-motosserra"),
      aprovadoInstrutor: true,
    }),
    inscricao("demo-motosserra", "demo-aluno-sebastiao", "confirmada", 27, {
      presencas: presencaTotal("demo-motosserra", 2),
      aprovadoInstrutor: true,
    }),
  ];

  const motosserra = turmaPorId.get("demo-motosserra")!;
  const certificados: Certificado[] = [
    {
      id: "demo-cert-1",
      sindicatoId: SINDICATO_ID,
      inscricaoId: inscricoes.find((i) => i.certificadoId === "demo-cert-1")!.id,
      alunoId: "demo-aluno-antonio",
      alunoNome: "Antônio Ribeiro da Silva",
      cursoId: motosserra.cursoId,
      cursoNome: motosserra.cursoNome,
      turmaId: motosserra.id,
      cargaHoraria: motosserra.cargaHoraria,
      codigo: `SJC-${ano}-OPE-4821`,
      arquivoId: null,
      fileName: null,
      emitidoEm: iso,
    },
  ];

  return { turmas, inscricoes, alunos, certificados, arquivos: [] };
}
