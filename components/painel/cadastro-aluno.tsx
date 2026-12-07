"use client";

import { useId, useState, type FormEvent } from "react";
import { apiEquipe } from "@/lib/client/equipe";
import { cidadesDaRegiao } from "@/lib/site-content";
import type { CategoriaAluno } from "@/lib/types";
import {
  cpfValido,
  formatarCpf,
  mascaraData,
  mascaraTelefone,
  normalizarNome,
  normalizarTelefone,
  parseDataNascimento,
} from "@/lib/validation";
import { usePainel } from "./contexto";
import { BotaoCarregando, Caixa, Campo, EscolhaDeCategoria, Janela, Mensagem, MensagemDeFalha, useAcao } from "./ui";

type CampoDoCadastro = "nome" | "cpf" | "dataNascimento" | "telefone" | "categoria" | "municipio" | "autorizou";

export function CadastroDeAluno({ aberta, aoFechar }: { aberta: boolean; aoFechar: () => void }) {
  const [rodada, setRodada] = useState(0);
  return (
    <Janela aberta={aberta} aoFechar={aoFechar} titulo="Cadastrar aluno" descricao="Registro de interessados que ainda não escolheram uma turma." larga>
      <Formulario key={rodada} aoFechar={aoFechar} aoRecomecar={() => setRodada((r) => r + 1)} />
    </Janela>
  );
}

function Formulario({ aoFechar, aoRecomecar }: { aoFechar: () => void; aoRecomecar: () => void }) {
  const { guardarAluno } = usePainel();
  const uid = useId();
  const [nome, setNome] = useState("");
  const [cpf, setCpf] = useState("");
  const [nascimento, setNascimento] = useState("");
  const [telefone, setTelefone] = useState("");
  const [categoria, setCategoria] = useState<CategoriaAluno | "">("");
  const [municipio, setMunicipio] = useState("São José dos Campos");
  const [propriedade, setPropriedade] = useState("");
  const [atividade, setAtividade] = useState("");
  const [associado, setAssociado] = useState(false);
  const [autorizou, setAutorizou] = useState(false);
  const [erros, setErros] = useState<Partial<Record<CampoDoCadastro, string>>>({});
  const [feito, setFeito] = useState<string | null>(null);
  const { executar, pendente, falha } = useAcao();

  async function enviar(evento: FormEvent) {
    evento.preventDefault();
    const e: Partial<Record<CampoDoCadastro, string>> = {};
    if (!normalizarNome(nome)) e.nome = "Informe o nome completo, conforme o documento.";
    if (!cpfValido(cpf)) e.cpf = "CPF inválido. Verifique os 11 dígitos.";
    if (nascimento.trim() && !parseDataNascimento(nascimento)) e.dataNascimento = "Data inválida. Use o formato dd/mm/aaaa.";
    if (!normalizarTelefone(telefone)) e.telefone = "Telefone com DDD, por exemplo (12) 98111-2233.";
    if (!categoria) e.categoria = "Selecione uma das opções.";
    if (!municipio.trim()) e.municipio = "Informe o município.";
    if (!autorizou) e.autorizou = "Confirme a autorização do aluno.";
    setErros(e);
    if (Object.keys(e).length > 0) return;

    await executar(async () => {
      const r = await apiEquipe.cadastrarAluno({
        nome,
        cpf,
        dataNascimento: nascimento,
        telefone,
        categoria: categoria as CategoriaAluno,
        municipio,
        propriedade: propriedade || null,
        atividadePrincipal: atividade || null,
        associado,
      });
      if (!r.ok) {
        if (r.erros) setErros(Object.fromEntries(r.erros.map((x) => [x.campo, x.mensagem])));
        return r;
      }
      guardarAluno(r.dados.aluno);
      setFeito(r.dados.aluno.nome);
      return null;
    });
  }

  if (feito) {
    return (
      <div>
        <Mensagem tom="ok" titulo="Aluno cadastrado">
          {feito}
        </Mensagem>
        <div className="mt-6 flex flex-wrap gap-2">
          <button type="button" onClick={aoRecomecar} className="btn btn-secondary">
            Cadastrar outra pessoa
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
      <Campo rotulo="Nome completo" erro={erros.nome}>
        {(p) => <input {...p} className="input" value={nome} onChange={(e) => setNome(e.target.value)} autoComplete="off" />}
      </Campo>
      <div className="grid gap-5 sm:grid-cols-2">
        <Campo rotulo="CPF" erro={erros.cpf}>
          {(p) => (
            <input
              {...p}
              className="input"
              value={cpf}
              onChange={(e) => setCpf(formatarCpf(e.target.value))}
              inputMode="numeric"
              autoComplete="off"
              placeholder="000.000.000-00"
            />
          )}
        </Campo>
        <Campo rotulo="Data de nascimento" dica="Opcional" erro={erros.dataNascimento}>
          {(p) => (
            <input
              {...p}
              className="input"
              value={nascimento}
              onChange={(e) => setNascimento(mascaraData(e.target.value))}
              inputMode="numeric"
              autoComplete="off"
              placeholder="dd/mm/aaaa"
            />
          )}
        </Campo>
        <Campo rotulo="WhatsApp ou telefone" erro={erros.telefone}>
          {(p) => (
            <input
              {...p}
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
          {(p) => (
            <>
              <input {...p} className="input" value={municipio} onChange={(e) => setMunicipio(e.target.value)} list={`${uid}-cidades`} />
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

      <div className="grid gap-5 sm:grid-cols-2">
        <Campo rotulo="Propriedade" dica="Opcional. Nome do sítio ou da fazenda.">
          {(p) => <input {...p} className="input" value={propriedade} onChange={(e) => setPropriedade(e.target.value)} />}
        </Campo>
        <Campo rotulo="Atividade principal" dica="Opcional. Ex.: leite, hortaliças.">
          {(p) => <input {...p} className="input" value={atividade} onChange={(e) => setAtividade(e.target.value)} />}
        </Campo>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Caixa marcada={associado} aoMudar={setAssociado}>
          Associado ao sindicato
        </Caixa>
        <div>
          <Caixa marcada={autorizou} aoMudar={setAutorizou} dica="Os dados são utilizados pelo Sindicato e pelo SENAR-SP exclusivamente para os cursos.">
            O aluno autorizou o cadastro
          </Caixa>
          {erros.autorizou ? <p className="field-error">{erros.autorizou}</p> : null}
        </div>
      </div>

      <MensagemDeFalha falha={falha} />

      <div className="flex flex-wrap gap-2 pt-1">
        <BotaoCarregando type="submit" pendente={pendente} className="btn btn-primary btn-lg">
          Cadastrar
        </BotaoCarregando>
        <button type="button" onClick={aoFechar} className="btn btn-ghost btn-lg">
          Cancelar
        </button>
      </div>
    </form>
  );
}
