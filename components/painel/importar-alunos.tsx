"use client";

import { FileSpreadsheet } from "lucide-react";
import { useState, type ChangeEvent } from "react";
import type { ResultadoImportacao } from "@/lib/api-types";
import { apiEquipe } from "@/lib/client/equipe";
import { salvarArquivo } from "@/lib/client/http";
import { lerCsv, modeloDeImportacao, prepararImportacao, rotulosImportacao, type CampoImportacao, type PlanilhaDeAlunos } from "@/lib/planilha";
import { usePainel } from "./contexto";
import { BotaoCarregando, Janela, Mensagem, MensagemDeFalha, useAcao } from "./ui";

const LIMITE_DE_LINHAS = 2000;
const CIDADE_PADRAO = "São José dos Campos";

/** Lê o arquivo como UTF-8 e, se não for, como o padrão antigo do Excel (Windows-1252). */
async function lerTexto(arquivo: File): Promise<string> {
  const bytes = await arquivo.arrayBuffer();
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("windows-1252").decode(bytes);
  }
}

export function ImportarAlunos({ aberta, aoFechar }: { aberta: boolean; aoFechar: () => void }) {
  return (
    <Janela
      aberta={aberta}
      aoFechar={aoFechar}
      titulo="Importar planilha de alunos"
      descricao="Importação dos cadastros que o Sindicato já possui, sem necessidade de redigitação."
      larga
    >
      <Importacao aoFechar={aoFechar} />
    </Janela>
  );
}

function Importacao({ aoFechar }: { aoFechar: () => void }) {
  const { recarregar } = usePainel();
  const [nomeDoArquivo, setNomeDoArquivo] = useState<string | null>(null);
  const [planilha, setPlanilha] = useState<PlanilhaDeAlunos | null>(null);
  const [erroDeLeitura, setErroDeLeitura] = useState<string | null>(null);
  const [resultado, setResultado] = useState<ResultadoImportacao | null>(null);
  const { executar, pendente, falha } = useAcao();

  async function aoEscolher(evento: ChangeEvent<HTMLInputElement>) {
    const arquivo = evento.target.files?.[0];
    evento.target.value = "";
    if (!arquivo) return;
    setResultado(null);
    setErroDeLeitura(null);
    setNomeDoArquivo(arquivo.name);
    if (!/\.(csv|txt)$/i.test(arquivo.name)) {
      setPlanilha(null);
      setErroDeLeitura("Use um arquivo .csv. No Excel: Arquivo › Salvar como › CSV (separado por vírgulas).");
      return;
    }
    const tabela = lerCsv(await lerTexto(arquivo));
    if (tabela.length < 2) {
      setPlanilha(null);
      setErroDeLeitura("A planilha está vazia ou contém apenas a linha de títulos.");
      return;
    }
    setPlanilha(prepararImportacao(tabela, CIDADE_PADRAO));
  }

  async function importar() {
    if (!planilha) return;
    await executar(async () => {
      const r = await apiEquipe.importarAlunos(planilha.linhas);
      if (!r.ok) return r;
      setResultado(r.dados.resultado);
      await recarregar();
      return null;
    });
  }

  if (resultado) {
    return (
      <div>
        <Mensagem tom={resultado.criados > 0 ? "ok" : "aviso"} titulo={`${resultado.criados} ${resultado.criados === 1 ? "aluno novo" : "alunos novos"}`}>
          {resultado.ignorados > 0 ? `${resultado.ignorados} já estavam cadastrados ou repetidos na planilha. ` : ""}
          {resultado.invalidos.length > 0 ? `${resultado.invalidos.length} com dados a corrigir.` : ""}
        </Mensagem>
        {resultado.invalidos.length > 0 ? (
          <div className="mt-5">
            <p className="font-bold text-ink">Linhas para corrigir na planilha</p>
            <ul className="mt-2 max-h-72 divide-y divide-line overflow-y-auto rounded-2xl bg-canvas px-4">
              {resultado.invalidos.slice(0, 200).map((x) => (
                <li key={x.linha} className="py-2.5 text-[0.9375rem]">
                  <span className="font-bold text-ink">Linha {x.linha}:</span> <span className="text-ink-2">{x.motivo}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        <div className="mt-6">
          <button type="button" onClick={aoFechar} className="btn btn-primary">
            Concluir
          </button>
        </div>
      </div>
    );
  }

  const reconhecidas = planilha ? (Object.keys(planilha.colunas) as CampoImportacao[]) : [];
  const grandeDemais = planilha ? planilha.linhas.length > LIMITE_DE_LINHAS : false;
  const podeImportar = planilha && planilha.faltando.length === 0 && planilha.linhas.length > 0 && !grandeDemais;

  return (
    <div className="space-y-5">
      <ol className="list-decimal space-y-1.5 pl-5 text-ink-2 marker:font-bold marker:text-brand-600">
        <li>No Excel, mantenha uma linha de títulos: Nome, CPF, Nascimento, Telefone, Categoria e Cidade.</li>
        <li>Salve como CSV (Arquivo › Salvar como › CSV).</li>
        <li>Selecione o arquivo. Cadastros com CPF já existente não são alterados.</li>
      </ol>

      <div className="flex flex-wrap items-center gap-3">
        <label className="btn btn-primary cursor-pointer has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent-400">
          <input type="file" accept=".csv,text/csv,text/plain" className="sr-only" onChange={(e) => void aoEscolher(e)} />
          <FileSpreadsheet className="size-5" aria-hidden />
          {nomeDoArquivo ? "Escolher outro arquivo" : "Escolher planilha"}
        </label>
        <button
          type="button"
          onClick={() => salvarArquivo("modelo-alunos.csv", new Blob([modeloDeImportacao()], { type: "text/csv;charset=utf-8" }))}
          className="btn btn-ghost"
        >
          Baixar modelo
        </button>
      </div>

      {erroDeLeitura ? <Mensagem tom="erro">{erroDeLeitura}</Mensagem> : null}

      {planilha ? (
        <div className="space-y-4">
          <p className="text-ink">
            <strong>{nomeDoArquivo}</strong>: {planilha.linhas.length} {planilha.linhas.length === 1 ? "pessoa" : "pessoas"}.
          </p>
          <p className="text-[0.9375rem] text-ink-2">
            Colunas reconhecidas: {reconhecidas.length ? reconhecidas.map((c) => rotulosImportacao[c]).join(", ") : "nenhuma"}.
          </p>
          {planilha.faltando.length > 0 ? (
            <Mensagem tom="erro" titulo="Faltam colunas">
              A planilha precisa ter: {planilha.faltando.map((c) => rotulosImportacao[c]).join(", ")}. Verifique os títulos da primeira linha.
            </Mensagem>
          ) : null}
          {planilha.semCidade && planilha.faltando.length === 0 ? (
            <Mensagem tom="aviso">Sem a coluna Cidade: todos vão ficar como {CIDADE_PADRAO}.</Mensagem>
          ) : null}
          {grandeDemais ? (
            <Mensagem tom="erro">Envie no máximo {LIMITE_DE_LINHAS.toLocaleString("pt-BR")} pessoas por vez. Divida a planilha em partes.</Mensagem>
          ) : null}

          {planilha.faltando.length === 0 ? (
            <div className="overflow-x-auto rounded-2xl bg-canvas">
              <table className="w-full min-w-[34rem] text-left text-[0.9375rem]">
                <caption className="px-4 pt-3 text-left text-sm font-semibold text-ink-3">Primeiras linhas</caption>
                <thead>
                  <tr className="text-sm text-ink-3">
                    <th className="px-4 py-2 font-semibold">Nome</th>
                    <th className="px-4 py-2 font-semibold">CPF</th>
                    <th className="px-4 py-2 font-semibold">Telefone</th>
                    <th className="px-4 py-2 font-semibold">Categoria</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {planilha.linhas.slice(0, 5).map((l, n) => (
                    <tr key={n}>
                      <td className="px-4 py-2 text-ink">{String(l.nome)}</td>
                      <td className="px-4 py-2 text-ink-2 tabular-nums">{String(l.cpf)}</td>
                      <td className="px-4 py-2 text-ink-2 tabular-nums">{String(l.telefone)}</td>
                      <td className="px-4 py-2 text-ink-2">{String(l.categoria)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
        </div>
      ) : null}

      <MensagemDeFalha falha={falha} />

      <div className="flex flex-wrap gap-2 pt-1">
        <BotaoCarregando pendente={pendente} disabled={!podeImportar} onClick={() => void importar()} className="btn btn-primary btn-lg">
          {planilha && podeImportar ? `Importar ${planilha.linhas.length} ${planilha.linhas.length === 1 ? "pessoa" : "pessoas"}` : "Importar"}
        </BotaoCarregando>
        <button type="button" onClick={aoFechar} className="btn btn-ghost btn-lg">
          Cancelar
        </button>
      </div>
    </div>
  );
}
