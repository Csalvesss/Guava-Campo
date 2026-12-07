"use client";

import Link from "next/link";
import { Plus } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { vagasRestantes } from "@/lib/business-rules";
import { diasPorExtenso, horariosDaTurma, periodoDasDatas, quantidadeDeDias } from "@/lib/format";
import { contarStatus, daTurma, grupoDaTurma, ocupadas, rotuloDaTurma } from "@/lib/painel";
import { cursoTipoLabels, type Turma } from "@/lib/types";
import { useDados, useHoje } from "../contexto";
import { NovaInscricao } from "../nova-inscricao";
import { Abas, Numeros, Pagina, Status, Vazio } from "../ui";
import { AbaCertificados } from "./certificados";
import { AbaInscritos } from "./inscritos";
import { AbaPresenca } from "./presenca";
import { AbaPrestacao } from "./prestacao";

type Aba = "inscritos" | "presenca" | "certificados" | "prestacao";

function abaDaUrl(valor: string | undefined): Aba {
  if (valor === "frequencia" || valor === "presenca") return "presenca";
  if (valor === "certificados" || valor === "prestacao") return valor;
  return "inscritos";
}

export function DetalheDaTurma({ id, abaInicial }: { id: string; abaInicial?: string }) {
  const dados = useDados();
  const turma = dados.turmas.find((t) => t.id === id);
  if (!turma) {
    return (
      <Pagina titulo="Turma não encontrada" voltar={{ href: "/sindicato/turmas", rotulo: "Todas as turmas" }}>
        <Vazio
          titulo="Esta turma não existe mais"
          texto="Ela pode ter sido excluída por outro membro da equipe."
          acao={
            <Link href="/sindicato/turmas" className="btn btn-secondary">
              Ver as turmas
            </Link>
          }
        />
      </Pagina>
    );
  }
  return <Conteudo turma={turma} abaInicial={abaDaUrl(abaInicial)} irDireto={Boolean(abaInicial)} />;
}

function Conteudo({ turma, abaInicial, irDireto }: { turma: Turma; abaInicial: Aba; irDireto: boolean }) {
  const dados = useDados();
  const hoje = useHoje();
  const [aba, setAba] = useState<Aba>(abaInicial);
  const [inscrevendo, setInscrevendo] = useState(false);
  const abasRef = useRef<HTMLDivElement>(null);

  // Quem chega por um aviso ("Lançar a presença de 07/12") cai direto na parte certa da turma.
  useEffect(() => {
    if (irDireto) abasRef.current?.scrollIntoView({ block: "start" });
  }, [irDireto]);

  function irPara(nova: Aba) {
    setAba(nova);
    abasRef.current?.scrollIntoView({ block: "start" });
  }

  const inscricoes = useMemo(() => daTurma(turma.id, dados.inscricoes), [turma.id, dados.inscricoes]);
  const contagem = contarStatus(inscricoes);
  const vagas = vagasRestantes(turma, inscricoes);
  const situacao = rotuloDaTurma(turma, hoje);
  const grupo = grupoDaTurma(turma, hoje);
  const podeInscrever = grupo === "proximas" || grupo === "andamento";
  const emitidos = inscricoes.filter((i) => i.certificadoEmitido).length;
  const paraEmitir = inscricoes.filter((i) => i.aptoCertificado && !i.certificadoEmitido).length;
  const ativas = inscricoes.length - contagem.desistente;

  return (
    <Pagina
      voltar={{ href: "/sindicato/turmas", rotulo: "Todas as turmas" }}
      titulo={turma.cursoNome}
      descricao={
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <Status tom={situacao.tom}>{situacao.texto}</Status>
          <span>{periodoDasDatas(turma.encontros)}</span>
          <span>{turma.local}</span>
        </div>
      }
      acoes={
        <>
          <Link href={`/sindicato/turmas/${encodeURIComponent(turma.id)}/editar`} className="btn btn-secondary">
            Editar turma
          </Link>
          {podeInscrever ? (
            <button type="button" onClick={() => setInscrevendo(true)} className="btn btn-primary">
              <Plus className="size-5" aria-hidden />
              Inscrever aluno
            </button>
          ) : null}
        </>
      }
    >
      <Numeros
        itens={[
          { rotulo: "Inscritos", valor: ocupadas(inscricoes), detalhe: `de ${turma.capacidade} vagas` },
          { rotulo: "Para confirmar", valor: contagem.pendente, detalhe: "inscrições novas" },
          {
            rotulo: "Lista de espera",
            valor: contagem.lista_espera,
            detalhe: vagas > 0 ? `${vagas} ${vagas === 1 ? "vaga livre" : "vagas livres"}` : "turma cheia",
          },
          {
            rotulo: "Certificados",
            valor: emitidos,
            detalhe: `${emitidos === 1 ? "emitido" : "emitidos"}${paraEmitir > 0 ? `, ${paraEmitir} para emitir` : ""}`,
          },
        ]}
      />

      <Ficha turma={turma} />

      <div ref={abasRef} className="mt-10 scroll-mt-20 lg:scroll-mt-6">
        <Abas
          rotulo="Partes da turma"
          ativa={aba}
          aoMudar={setAba}
          abas={[
            { id: "inscritos", rotulo: "Inscritos", contagem: ativas },
            { id: "presenca", rotulo: "Presença" },
            { id: "certificados", rotulo: "Certificados" },
            { id: "prestacao", rotulo: "Prestação de contas" },
          ]}
        />
      </div>
      <div className="mt-6" role="tabpanel">
        {aba === "inscritos" ? <AbaInscritos turma={turma} inscricoes={inscricoes} aoInscrever={podeInscrever ? () => setInscrevendo(true) : undefined} /> : null}
        {aba === "presenca" ? <AbaPresenca turma={turma} inscricoes={inscricoes} /> : null}
        {aba === "certificados" ? <AbaCertificados turma={turma} inscricoes={inscricoes} /> : null}
        {aba === "prestacao" ? <AbaPrestacao turma={turma} inscricoes={inscricoes} irPara={irPara} /> : null}
      </div>

      <NovaInscricao aberta={inscrevendo} aoFechar={() => setInscrevendo(false)} turmaFixa={turma} />
    </Pagina>
  );
}

function Item({ rotulo, children }: { rotulo: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-sm font-semibold text-ink-3">{rotulo}</dt>
      <dd className="mt-0.5 text-ink">{children}</dd>
    </div>
  );
}

function Ficha({ turma }: { turma: Turma }) {
  const horarios = horariosDaTurma(turma.encontros);
  const itens = (
    <>
      <Item rotulo="Dias de aula">
        {diasPorExtenso(turma.encontros)}
        <span className="text-ink-3"> · {quantidadeDeDias(turma.encontros)}</span>
      </Item>
      <Item rotulo="Horário">{horarios ?? "A definir"}</Item>
      <Item rotulo="Carga horária">
        {turma.cargaHoraria} horas <span className="text-ink-3">· {cursoTipoLabels[turma.tipoCurso]}</span>
      </Item>
      <Item rotulo="Local">
        {turma.local}
        {turma.endereco ? <span className="block text-ink-3">{turma.endereco}</span> : null}
        {turma.mapsUrl ? (
          <a href={turma.mapsUrl} target="_blank" rel="noopener noreferrer" className="link text-[0.9375rem]">
            Ver no mapa
          </a>
        ) : null}
      </Item>
      <Item rotulo="Instrutor">{turma.instrutorNome ?? <span className="text-ink-3">A definir</span>}</Item>
      <Item rotulo="Projeto no SICP">
        {turma.numeroProjeto ?? <span className="text-ink-3">Não informado</span>}
        {turma.numeroOficio ? <span className="block text-ink-3">Ofício {turma.numeroOficio}</span> : null}
      </Item>
      <Item rotulo="Inscrição pelo site">
        {turma.publicadaNoPortal ? "Aparece no site" : "Oculta no site"}
        <span className="block text-ink-3">
          {turma.confirmacaoAutomatica ? "Confirmação automática até o limite de vagas" : "Confirmação individual pela equipe"}
        </span>
      </Item>
      <Item rotulo="Participantes">
        Até {turma.capacidade}
        {turma.minParticipantes ? <span className="text-ink-3"> · mínimo {turma.minParticipantes}</span> : null}
      </Item>
      <Item rotulo="Grupo da turma">
        {turma.whatsappGrupoUrl ? (
          <a href={turma.whatsappGrupoUrl} target="_blank" rel="noopener noreferrer" className="link">
            Abrir grupo do WhatsApp
          </a>
        ) : (
          <span className="text-ink-3">Sem grupo</span>
        )}
        {turma.supervisorSenar ? (
          <span className="block text-ink-3">
            Supervisor SENAR: {turma.supervisorSenar.nome}
            {turma.supervisorSenar.contato ? ` · ${turma.supervisorSenar.contato}` : ""}
          </span>
        ) : null}
      </Item>
    </>
  );

  return (
    <>
      {/* Celular: fechado, para a lista de alunos e a presença ficarem perto do topo */}
      <details className="group card mt-6 sm:hidden">
        <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-5 font-bold text-ink [&::-webkit-details-marker]:hidden">
          Dados da turma
          <span className="text-[0.9375rem] text-brand-700">
            <span className="group-open:hidden">Mostrar</span>
            <span className="hidden group-open:inline">Esconder</span>
          </span>
        </summary>
        <dl className="grid gap-y-5 px-5 pt-1 pb-5">{itens}</dl>
      </details>
      <dl className="card mt-6 hidden gap-x-8 gap-y-5 p-6 sm:grid sm:grid-cols-2 lg:grid-cols-3">{itens}</dl>
    </>
  );
}
