"use client";

import { useId, useMemo, useState, type FormEvent } from "react";
import { primeiroDia, vagasRestantes } from "@/lib/business-rules";
import { apiEquipe } from "@/lib/client/equipe";
import { diaParaBr, formatShortDate } from "@/lib/dates";
import { daTurma, grupoDaTurma, ordenarTurmas } from "@/lib/painel";
import { cidadesDaRegiao } from "@/lib/site-content";
import type { Aluno, CategoriaAluno, Inscricao, Turma } from "@/lib/types";
import {
  cpfValido,
  formatarCpf,
  mascaraData,
  mascaraTelefone,
  normalizarNome,
  normalizarTelefone,
  parseDataNascimento,
  somenteDigitos,
} from "@/lib/validation";
import { linkWhatsappDoAluno } from "./acoes-inscricao";
import { useDados, useHoje, usePainel } from "./contexto";
import { BotaoCarregando, Caixa, Campo, EscolhaDeCategoria, Janela, Mensagem, MensagemDeFalha, useAcao } from "./ui";

type CampoDoForm = "turmaId" | "cpf" | "nome" | "dataNascimento" | "telefone" | "categoria" | "municipio" | "autorizacaoAluno";

/** Turmas que ainda recebem inscrição pela equipe (não concluídas nem canceladas). */
export function useTurmasParaInscrever(): Turma[] {
  const dados = useDados();
  const hoje = useHoje();
  return useMemo(
    () =>
      ordenarTurmas(
        dados.turmas.filter((t) => {
          const grupo = grupoDaTurma(t, hoje);
          return grupo === "proximas" || grupo === "andamento";
        }),
        hoje,
      ),
    [dados.turmas, hoje],
  );
}

export function NovaInscricao({
  aberta,
  aoFechar,
  turmaFixa,
  alunoInicial,
}: {
  aberta: boolean;
  aoFechar: () => void;
  turmaFixa?: Turma;
  alunoInicial?: Aluno;
}) {
  const [rodada, setRodada] = useState(0);
  return (
    <Janela
      aberta={aberta}
      aoFechar={aoFechar}
      titulo="Nova inscrição"
      descricao={turmaFixa ? turmaFixa.cursoNome : "Inscrições recebidas por telefone, WhatsApp ou na sede."}
      larga
    >
      <Formulario
        key={rodada}
        turmaFixa={turmaFixa}
        alunoInicial={rodada === 0 ? alunoInicial : undefined}
        aoFechar={aoFechar}
        aoRecomecar={() => setRodada((r) => r + 1)}
      />
    </Janela>
  );
}

function Formulario({
  turmaFixa,
  alunoInicial,
  aoFechar,
  aoRecomecar,
}: {
  turmaFixa?: Turma;
  alunoInicial?: Aluno;
  aoFechar: () => void;
  aoRecomecar: () => void;
}) {
  const dados = useDados();
  const { guardarAluno, guardarInscricao } = usePainel();
  const turmas = useTurmasParaInscrever();
  const uid = useId();

  const [turmaId, setTurmaId] = useState(turmaFixa?.id ?? "");
  const [cpf, setCpf] = useState(alunoInicial?.cpf ?? "");
  const [nome, setNome] = useState(alunoInicial?.nome ?? "");
  const [nascimento, setNascimento] = useState(alunoInicial?.dataNascimento ? diaParaBr(alunoInicial.dataNascimento) : "");
  const [telefone, setTelefone] = useState(alunoInicial?.telefone ?? "");
  const [categoria, setCategoria] = useState<CategoriaAluno | "">(alunoInicial?.categoria ?? "");
  const [municipio, setMunicipio] = useState(alunoInicial?.municipio ?? "São José dos Campos");
  const [autorizou, setAutorizou] = useState(false);
  const [jaCadastrado, setJaCadastrado] = useState<Aluno | null>(alunoInicial ?? null);
  const [erros, setErros] = useState<Partial<Record<CampoDoForm, string>>>({});
  const [feita, setFeita] = useState<{ inscricao: Inscricao; turma: Turma } | null>(null);
  const { executar, pendente, falha } = useAcao();

  function aoMudarCpf(valor: string) {
    setCpf(formatarCpf(valor));
    const digitos = somenteDigitos(valor);
    const aluno = digitos.length === 11 ? dados.alunos.find((a) => somenteDigitos(a.cpf) === digitos) : undefined;
    setJaCadastrado(aluno ?? null);
    if (aluno) {
      setNome(aluno.nome);
      setTelefone(aluno.telefone);
      setCategoria(aluno.categoria);
      setMunicipio(aluno.municipio);
      if (aluno.dataNascimento) setNascimento(diaParaBr(aluno.dataNascimento));
    }
  }

  function validar(): Partial<Record<CampoDoForm, string>> {
    const e: Partial<Record<CampoDoForm, string>> = {};
    if (!turmaId) e.turmaId = "Selecione a turma.";
    if (!cpfValido(cpf)) e.cpf = "CPF inválido. Verifique os 11 dígitos.";
    if (!normalizarNome(nome)) e.nome = "Informe o nome completo, conforme o documento.";
    if (nascimento.trim() && !parseDataNascimento(nascimento)) e.dataNascimento = "Data inválida. Use o formato dd/mm/aaaa, por exemplo 15/03/1972.";
    if (!normalizarTelefone(telefone)) e.telefone = "Telefone com DDD, por exemplo (12) 98111-2233.";
    if (!categoria) e.categoria = "Selecione uma das opções.";
    if (!municipio.trim()) e.municipio = "Informe o município.";
    if (!autorizou) e.autorizacaoAluno = "Confirme a autorização do aluno.";
    return e;
  }

  async function enviar(evento: FormEvent) {
    evento.preventDefault();
    const encontrados = validar();
    setErros(encontrados);
    if (Object.keys(encontrados).length > 0) return;
    const turma = dados.turmas.find((t) => t.id === turmaId);
    if (!turma) return;

    await executar(async () => {
      const r = await apiEquipe.inscrever({
        turmaId,
        cpf,
        nome,
        dataNascimento: nascimento,
        telefone,
        categoria: categoria as CategoriaAluno,
        municipio,
        autorizacaoAluno: autorizou,
      });
      if (!r.ok) {
        if (r.erros) setErros(Object.fromEntries(r.erros.map((x) => [x.campo, x.mensagem])));
        return r;
      }
      guardarAluno(r.dados.aluno);
      guardarInscricao(r.dados.inscricao);
      setFeita({ inscricao: r.dados.inscricao, turma });
      return null;
    });
  }

  if (feita) {
    const { inscricao, turma } = feita;
    const titulo =
      inscricao.status === "confirmada"
        ? "Vaga confirmada"
        : inscricao.status === "lista_espera"
          ? "Turma completa: inscrição na lista de espera"
          : "Inscrição registrada: vaga a confirmar";
    return (
      <div>
        <Mensagem tom="ok" titulo={titulo}>
          {inscricao.alunoNome} · {turma.cursoNome}
        </Mensagem>
        <div className="mt-6 flex flex-wrap gap-2">
          <a href={linkWhatsappDoAluno(inscricao, turma)} target="_blank" rel="noopener noreferrer" className="btn btn-zap">
            Avisar pelo WhatsApp
          </a>
          <button type="button" onClick={aoRecomecar} className="btn btn-secondary">
            Inscrever outra pessoa
          </button>
          <button type="button" onClick={aoFechar} className="btn btn-ghost">
            Fechar
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={(e) => void enviar(e)} noValidate className="space-y-5">
      {turmaFixa ? null : (
        <Campo rotulo="Turma" erro={erros.turmaId}>
          {(props) => (
            <select {...props} className="input" value={turmaId} onChange={(e) => setTurmaId(e.target.value)}>
              <option value="">Escolha a turma</option>
              {turmas.map((t) => {
                const inicio = primeiroDia(t);
                const vagas = vagasRestantes(t, daTurma(t.id, dados.inscricoes));
                return (
                  <option key={t.id} value={t.id}>
                    {t.cursoNome}
                    {inicio ? ` · ${formatShortDate(`${inicio}T12:00:00-03:00`)}` : ""}
                    {vagas > 0 ? ` · ${vagas} ${vagas === 1 ? "vaga" : "vagas"}` : " · cheia"}
                  </option>
                );
              })}
            </select>
          )}
        </Campo>
      )}

      <div className="grid gap-5 sm:grid-cols-2">
        <Campo
          rotulo="CPF"
          erro={erros.cpf}
          dica={jaCadastrado ? `Já cadastrado: ${jaCadastrado.nome}. Os dados foram preenchidos.` : undefined}
        >
          {(props) => (
            <input
              {...props}
              className="input"
              value={cpf}
              onChange={(e) => aoMudarCpf(e.target.value)}
              inputMode="numeric"
              autoComplete="off"
              placeholder="000.000.000-00"
            />
          )}
        </Campo>
        <Campo rotulo="Data de nascimento" dica="Opcional" erro={erros.dataNascimento}>
          {(props) => (
            <input
              {...props}
              className="input"
              value={nascimento}
              onChange={(e) => setNascimento(mascaraData(e.target.value))}
              inputMode="numeric"
              autoComplete="off"
              placeholder="dd/mm/aaaa"
            />
          )}
        </Campo>
      </div>

      <Campo rotulo="Nome completo" erro={erros.nome}>
        {(props) => (
          <input {...props} className="input" value={nome} onChange={(e) => setNome(e.target.value)} autoComplete="off" />
        )}
      </Campo>

      <div className="grid gap-5 sm:grid-cols-2">
        <Campo rotulo="WhatsApp ou telefone" erro={erros.telefone}>
          {(props) => (
            <input
              {...props}
              className="input"
              value={telefone}
              onChange={(e) => setTelefone(mascaraTelefone(e.target.value))}
              inputMode="tel"
              autoComplete="off"
              placeholder="(12) 98111-2233"
            />
          )}
        </Campo>
        <Campo rotulo="Município de residência" erro={erros.municipio}>
          {(props) => (
            <>
              <input
                {...props}
                className="input"
                value={municipio}
                onChange={(e) => setMunicipio(e.target.value)}
                list={`${uid}-cidades`}
                autoComplete="off"
              />
              <datalist id={`${uid}-cidades`}>
                {cidadesDaRegiao.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </>
          )}
        </Campo>
      </div>

      <EscolhaDeCategoria valor={categoria} aoMudar={setCategoria} erro={erros.categoria} />

      <div>
        <Caixa marcada={autorizou} aoMudar={setAutorizou} dica="Informe ao aluno que os dados serão utilizados pelo Sindicato e pelo SENAR-SP exclusivamente para o curso.">
          O aluno autorizou o uso dos dados para a inscrição
        </Caixa>
        {erros.autorizacaoAluno ? <p className="field-error">{erros.autorizacaoAluno}</p> : null}
      </div>

      <MensagemDeFalha falha={falha} />

      <div className="flex flex-wrap gap-2 pt-1">
        <BotaoCarregando type="submit" pendente={pendente} className="btn btn-primary btn-lg">
          Fazer inscrição
        </BotaoCarregando>
        <button type="button" onClick={aoFechar} className="btn btn-ghost btn-lg">
          Cancelar
        </button>
      </div>
    </form>
  );
}
