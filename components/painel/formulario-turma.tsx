"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus, X } from "lucide-react";
import { useId, useMemo, useState, type FormEvent, type ReactNode } from "react";
import type { TurmaInput } from "@/lib/api-types";
import { horasDoPeriodo } from "@/lib/business-rules";
import { apiEquipe } from "@/lib/client/equipe";
import { diaDaSemana, diaLocal, isoDoDia, somarDias } from "@/lib/dates";
import { daTurma, turmaParaInput } from "@/lib/painel";
import { cursoTipoLabels, turmaStatusLabels, type CursoTipo, type Turma, type TurmaStatus } from "@/lib/types";
import { useDados, useHoje, usePainel } from "./contexto";
import { BotaoCarregando, Caixa, Campo, MensagemDeFalha, Pagina, Vazio, useAcao } from "./ui";

type Periodo = "inteiro" | "manha" | "tarde";

interface DiaDoForm {
  chave: number;
  dia: string;
  periodo: Periodo;
}

interface Valores {
  cursoNome: string;
  tipoCurso: CursoTipo;
  eixo: string;
  descricao: string;
  manhaInicio: string;
  manhaFim: string;
  tardeInicio: string;
  tardeFim: string;
  dias: DiaDoForm[];
  cargaHoraria: string;
  capacidade: string;
  minParticipantes: string;
  status: TurmaStatus;
  publicadaNoPortal: boolean;
  confirmacaoAutomatica: boolean;
  whatsappGrupoUrl: string;
  local: string;
  endereco: string;
  mapsUrl: string;
  municipio: string;
  instrutorNome: string;
  numeroProjeto: string;
  sicpProjetoId: string;
  numeroOficio: string;
  supervisorNome: string;
  supervisorContato: string;
}

type Erros = Partial<Record<keyof Valores, string>>;

const STATUS_DO_FORM: { valor: TurmaStatus; texto: string }[] = [
  { valor: "mobilizacao", texto: "Mobilização" },
  { valor: "solicitada", texto: "Solicitada ao SENAR" },
  { valor: "confirmada", texto: "Confirmada pelo SENAR" },
  { valor: "em_andamento", texto: turmaStatusLabels.em_andamento },
  { valor: "concluida", texto: turmaStatusLabels.concluida },
  { valor: "cancelada", texto: turmaStatusLabels.cancelada },
];

const faixa = (inicio: string, fim: string) => `${inicio}-${fim}`;

function separar(horario: string | null): [string, string] | null {
  const m = horario?.match(/^(\d{1,2}:\d{2})\s*-\s*(\d{1,2}:\d{2})$/);
  return m ? [m[1].padStart(5, "0"), m[2].padStart(5, "0")] : null;
}

function valoresIniciais(turma?: Turma): Valores {
  const manha = separar(turma?.encontros.find((e) => e.horarioManha)?.horarioManha ?? null) ?? ["08:00", "12:00"];
  const tarde = separar(turma?.encontros.find((e) => e.horarioTarde)?.horarioTarde ?? null) ?? ["13:00", "17:00"];
  const soma = turma?.encontros.reduce((s, e) => s + e.cargaHoraria, 0) ?? 0;
  return {
    cursoNome: turma?.cursoNome ?? "",
    tipoCurso: turma?.tipoCurso ?? "FPR",
    eixo: turma?.eixo ?? "",
    descricao: turma?.descricao ?? "",
    manhaInicio: manha[0],
    manhaFim: manha[1],
    tardeInicio: tarde[0],
    tardeFim: tarde[1],
    dias: [...(turma?.encontros ?? [])]
      .sort((a, b) => a.data.localeCompare(b.data))
      .map((e, i) => ({
        chave: i,
        dia: diaLocal(e.data),
        periodo: e.horarioManha && e.horarioTarde ? "inteiro" : e.horarioManha ? "manha" : "tarde",
      })),
    cargaHoraria: turma && turma.cargaHoraria !== soma ? String(turma.cargaHoraria) : "",
    capacidade: turma ? String(turma.capacidade) : "",
    minParticipantes: turma?.minParticipantes ? String(turma.minParticipantes) : "",
    status: turma?.status ?? "mobilizacao",
    publicadaNoPortal: turma?.publicadaNoPortal ?? true,
    confirmacaoAutomatica: turma?.confirmacaoAutomatica ?? false,
    whatsappGrupoUrl: turma?.whatsappGrupoUrl ?? "",
    local: turma?.local ?? "",
    endereco: turma?.endereco ?? "",
    mapsUrl: turma?.mapsUrl ?? "",
    municipio: turma?.municipio ?? "São José dos Campos",
    instrutorNome: turma?.instrutorNome ?? "",
    numeroProjeto: turma?.numeroProjeto ?? "",
    sicpProjetoId: turma?.sicpProjetoId ?? "",
    numeroOficio: turma?.numeroOficio ?? "",
    supervisorNome: turma?.supervisorSenar?.nome ?? "",
    supervisorContato: turma?.supervisorSenar?.contato ?? "",
  };
}

function montarEncontros(v: Valores) {
  const manha = faixa(v.manhaInicio, v.manhaFim);
  const tarde = faixa(v.tardeInicio, v.tardeFim);
  return v.dias
    .filter((d) => d.dia)
    .map((d) => {
      const horarioManha = d.periodo === "tarde" ? null : manha;
      const horarioTarde = d.periodo === "manha" ? null : tarde;
      return {
        data: isoDoDia(d.dia, (horarioManha ?? horarioTarde ?? "08:00").slice(0, 5)),
        cargaHoraria: horasDoPeriodo(horarioManha) + horasDoPeriodo(horarioTarde),
        horarioManha,
        horarioTarde,
      };
    })
    .sort((a, b) => a.data.localeCompare(b.data));
}

function validar(v: Valores): Erros {
  const e: Erros = {};
  if (v.cursoNome.trim().length < 3) e.cursoNome = "Informe o nome do curso.";
  if (!v.local.trim()) e.local = "Informe o local das aulas.";
  const usados = v.dias.filter((d) => d.dia);
  if (usados.length === 0) e.dias = "Inclua pelo menos um dia de aula.";
  else if (new Set(usados.map((d) => d.dia)).size !== usados.length) e.dias = "Há dois dias com a mesma data.";
  const usaManha = usados.some((d) => d.periodo !== "tarde");
  const usaTarde = usados.some((d) => d.periodo !== "manha");
  if (usaManha && horasDoPeriodo(faixa(v.manhaInicio, v.manhaFim)) <= 0) e.manhaInicio = "O término da manhã deve ser posterior ao início.";
  if (usaTarde && horasDoPeriodo(faixa(v.tardeInicio, v.tardeFim)) <= 0) e.tardeInicio = "O término da tarde deve ser posterior ao início.";
  const capacidade = Number(v.capacidade);
  if (!Number.isInteger(capacidade) || capacidade < 1 || capacidade > 500) e.capacidade = "Use um número de 1 a 500.";
  if (v.minParticipantes) {
    const minimo = Number(v.minParticipantes);
    if (!Number.isInteger(minimo) || minimo < 1 || minimo > capacidade) e.minParticipantes = "Use um número entre 1 e o máximo de vagas.";
  }
  if (v.cargaHoraria && !(Number(v.cargaHoraria) > 0)) e.cargaHoraria = "Use um número de horas maior que zero.";
  return e;
}

function paraInput(v: Valores, base?: Turma): TurmaInput {
  const texto = (s: string) => s.trim() || null;
  const dados: TurmaInput = {
    cursoNome: v.cursoNome.trim(),
    tipoCurso: v.tipoCurso,
    eixo: texto(v.eixo),
    descricao: texto(v.descricao),
    cargaHoraria: v.cargaHoraria ? Number(v.cargaHoraria) : 0,
    instrutorNome: texto(v.instrutorNome),
    local: v.local.trim(),
    endereco: texto(v.endereco),
    mapsUrl: texto(v.mapsUrl),
    municipio: v.municipio.trim() || "São José dos Campos",
    encontros: montarEncontros(v),
    capacidade: Number(v.capacidade),
    minParticipantes: v.minParticipantes ? Number(v.minParticipantes) : null,
    status: v.status,
    publicadaNoPortal: v.publicadaNoPortal,
    confirmacaoAutomatica: v.confirmacaoAutomatica,
    whatsappGrupoUrl: texto(v.whatsappGrupoUrl),
    supervisorSenar: v.supervisorNome.trim() ? { nome: v.supervisorNome.trim(), contato: v.supervisorContato.trim() } : null,
    numeroOficio: texto(v.numeroOficio),
    sicpProjetoId: texto(v.sicpProjetoId),
    numeroProjeto: texto(v.numeroProjeto),
    prestacaoEnviadaEm: base?.prestacaoEnviadaEm ?? null,
  };
  return base ? turmaParaInput(base, dados) : dados;
}

/* ---------------- Páginas ---------------- */

export function EditarTurma({ id }: { id: string }) {
  const dados = useDados();
  const turma = dados.turmas.find((t) => t.id === id);
  if (!turma) {
    return (
      <Pagina titulo="Turma não encontrada" voltar={{ href: "/sindicato/turmas", rotulo: "Todas as turmas" }}>
        <Vazio titulo="Esta turma não existe mais" />
      </Pagina>
    );
  }
  return <FormularioDeTurma turma={turma} />;
}

export function FormularioDeTurma({ turma }: { turma?: Turma }) {
  const dados = useDados();
  const hoje = useHoje();
  const router = useRouter();
  const { guardarTurma, recarregar } = usePainel();
  const uid = useId();
  const [v, setV] = useState<Valores>(() => valoresIniciais(turma));
  const [erros, setErros] = useState<Erros>({});
  const { executar, pendente, falha } = useAcao();

  const cursosConhecidos = useMemo(
    () => [...new Set(dados.turmas.map((t) => t.cursoNome))].sort((a, b) => a.localeCompare(b, "pt-BR")),
    [dados.turmas],
  );
  const soma = montarEncontros(v).reduce((s, e) => s + e.cargaHoraria, 0);
  const voltar = turma ? `/sindicato/turmas/${encodeURIComponent(turma.id)}` : "/sindicato/turmas";

  function mudar<K extends keyof Valores>(campo: K, valor: Valores[K]) {
    setV((atual) => ({ ...atual, [campo]: valor }));
  }

  async function salvar(evento: FormEvent) {
    evento.preventDefault();
    const encontrados = validar(v);
    setErros(encontrados);
    if (Object.keys(encontrados).length > 0) {
      document.getElementById(`${uid}-erros`)?.focus();
      return;
    }
    await executar(async () => {
      const input = paraInput(v, turma);
      const r = turma ? await apiEquipe.atualizarTurma(turma.id, input) : await apiEquipe.criarTurma(input);
      if (!r.ok) return r;
      guardarTurma(r.dados.turma);
      if (turma) await recarregar();
      router.push(`/sindicato/turmas/${encodeURIComponent(r.dados.turma.id)}`);
      return null;
    });
  }

  const quantidadeDeErros = Object.keys(erros).length;

  return (
    <Pagina
      titulo={turma ? "Editar turma" : "Nova turma"}
      descricao={turma ? turma.cursoNome : "As informações são exibidas no site e utilizadas na prestação de contas."}
      voltar={{ href: voltar, rotulo: turma ? "Voltar para a turma" : "Todas as turmas" }}
    >
      <form onSubmit={(e) => void salvar(e)} noValidate className="space-y-6">
        <div id={`${uid}-erros`} tabIndex={-1} className="outline-none">
          {quantidadeDeErros > 0 ? (
            <MensagemDeFalha
              falha={{
                ok: false,
                status: 400,
                titulo: "Verifique os campos indicados",
                mensagem: Object.values(erros).join(" "),
              }}
            />
          ) : null}
        </div>

        <Secao titulo="Curso">
          <Campo rotulo="Nome do curso" erro={erros.cursoNome} dica="Conforme o catálogo do SENAR-SP.">
            {(p) => (
              <>
                <input
                  {...p}
                  className="input"
                  value={v.cursoNome}
                  onChange={(e) => mudar("cursoNome", e.target.value)}
                  list={`${uid}-cursos`}
                  autoComplete="off"
                />
                <datalist id={`${uid}-cursos`}>
                  {cursosConhecidos.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </>
            )}
          </Campo>
          <div className="grid gap-5 sm:grid-cols-2">
            <Campo rotulo="Tipo">
              {(p) => (
                <select {...p} className="input" value={v.tipoCurso} onChange={(e) => mudar("tipoCurso", e.target.value as CursoTipo)}>
                  {(Object.keys(cursoTipoLabels) as CursoTipo[]).map((t) => (
                    <option key={t} value={t}>
                      {cursoTipoLabels[t]}
                    </option>
                  ))}
                </select>
              )}
            </Campo>
            <Campo rotulo="Área" dica="Opcional. Ex.: Olericultura, Pecuária leiteira.">
              {(p) => <input {...p} className="input" value={v.eixo} onChange={(e) => mudar("eixo", e.target.value)} />}
            </Campo>
          </div>
          <Campo rotulo="Sobre o curso" dica="Exibida no site. Descreva brevemente o conteúdo do curso.">
            {(p) => (
              <textarea
                {...p}
                className="input min-h-28 py-3"
                value={v.descricao}
                maxLength={600}
                onChange={(e) => mudar("descricao", e.target.value)}
              />
            )}
          </Campo>
        </Secao>

        <Secao titulo="Dias e horários">
          <div className="grid gap-5 sm:grid-cols-2">
            <Horario
              rotulo="Manhã"
              inicio={v.manhaInicio}
              fim={v.manhaFim}
              erro={erros.manhaInicio}
              aoMudar={(i, f) => setV((a) => ({ ...a, manhaInicio: i, manhaFim: f }))}
            />
            <Horario
              rotulo="Tarde"
              inicio={v.tardeInicio}
              fim={v.tardeFim}
              erro={erros.tardeInicio}
              aoMudar={(i, f) => setV((a) => ({ ...a, tardeInicio: i, tardeFim: f }))}
            />
          </div>

          <Gerador hoje={diaLocal(hoje)} aoGerar={(dias) => mudar("dias", dias)} />

          <ListaDeDias dias={v.dias} erro={erros.dias} aoMudar={(dias) => mudar("dias", dias)} />

          <Campo
            rotulo="Carga horária do curso (horas)"
            erro={erros.cargaHoraria}
            dica={`Soma dos dias: ${soma} horas. Deixe em branco para usar a soma.`}
            className="sm:max-w-xs"
          >
            {(p) => (
              <input
                {...p}
                className="input"
                inputMode="numeric"
                value={v.cargaHoraria}
                placeholder={String(soma || "")}
                onChange={(e) => mudar("cargaHoraria", e.target.value.replace(/[^\d.,]/g, "").replace(",", "."))}
              />
            )}
          </Campo>
        </Secao>

        <Secao titulo="Vagas e inscrição">
          <div className="grid gap-5 sm:grid-cols-3">
            <Campo rotulo="Máximo de alunos" erro={erros.capacidade}>
              {(p) => (
                <input
                  {...p}
                  className="input"
                  inputMode="numeric"
                  value={v.capacidade}
                  onChange={(e) => mudar("capacidade", e.target.value.replace(/\D/g, ""))}
                />
              )}
            </Campo>
            <Campo rotulo="Mínimo para abrir" dica="Opcional" erro={erros.minParticipantes}>
              {(p) => (
                <input
                  {...p}
                  className="input"
                  inputMode="numeric"
                  value={v.minParticipantes}
                  onChange={(e) => mudar("minParticipantes", e.target.value.replace(/\D/g, ""))}
                />
              )}
            </Campo>
            <Campo rotulo="Situação" dica="Mobilização: reunião de interessados antes da solicitação ao SENAR.">
              {(p) => (
                <select {...p} className="input" value={v.status} onChange={(e) => mudar("status", e.target.value as TurmaStatus)}>
                  {STATUS_DO_FORM.map((s) => (
                    <option key={s.valor} value={s.valor}>
                      {s.texto}
                    </option>
                  ))}
                </select>
              )}
            </Campo>
          </div>
          <div className="grid gap-3 lg:grid-cols-2">
            <Caixa
              marcada={v.publicadaNoPortal}
              aoMudar={(x) => mudar("publicadaNoPortal", x)}
              dica="A turma fica visível no site e recebe inscrições online."
            >
              Mostrar no site
            </Caixa>
            <Caixa
              marcada={v.confirmacaoAutomatica}
              aoMudar={(x) => mudar("confirmacaoAutomatica", x)}
              dica="As inscrições são confirmadas automaticamente até o limite de vagas. As demais seguem para a lista de espera."
            >
              Confirmação automática
            </Caixa>
          </div>
          <Campo rotulo="Link do grupo do WhatsApp da turma" dica="Opcional. O aluno confirmado vê o link em Minhas inscrições.">
            {(p) => (
              <input
                {...p}
                className="input"
                inputMode="url"
                value={v.whatsappGrupoUrl}
                placeholder="https://chat.whatsapp.com/..."
                onChange={(e) => mudar("whatsappGrupoUrl", e.target.value)}
              />
            )}
          </Campo>
        </Secao>

        <Secao titulo="Local">
          <div className="grid gap-5 sm:grid-cols-2">
            <Campo rotulo="Nome do local" erro={erros.local}>
              {(p) => (
                <input
                  {...p}
                  className="input"
                  value={v.local}
                  placeholder="Ex.: Sede do Sindicato Rural"
                  onChange={(e) => mudar("local", e.target.value)}
                />
              )}
            </Campo>
            <Campo rotulo="Cidade">
              {(p) => <input {...p} className="input" value={v.municipio} onChange={(e) => mudar("municipio", e.target.value)} />}
            </Campo>
          </div>
          <Campo rotulo="Endereço" dica="Opcional. Rua, número e bairro.">
            {(p) => <input {...p} className="input" value={v.endereco} onChange={(e) => mudar("endereco", e.target.value)} />}
          </Campo>
          <Campo rotulo="Link do mapa" dica="Opcional. Copie o link do Google Maps.">
            {(p) => (
              <input
                {...p}
                className="input"
                inputMode="url"
                value={v.mapsUrl}
                placeholder="https://maps.app.goo.gl/..."
                onChange={(e) => mudar("mapsUrl", e.target.value)}
              />
            )}
          </Campo>
        </Secao>

        <Secao titulo="SENAR e SICP" descricao="Uso interno. Facilita a localização da turma no SICP e a prestação de contas.">
          <div className="grid gap-5 sm:grid-cols-2">
            <Campo rotulo="Instrutor">
              {(p) => <input {...p} className="input" value={v.instrutorNome} onChange={(e) => mudar("instrutorNome", e.target.value)} />}
            </Campo>
            <Campo rotulo="Número do projeto no SICP" dica="Ex.: 123-2026">
              {(p) => <input {...p} className="input" value={v.numeroProjeto} onChange={(e) => mudar("numeroProjeto", e.target.value)} />}
            </Campo>
            <Campo rotulo="Número do ofício" dica="Opcional">
              {(p) => <input {...p} className="input" value={v.numeroOficio} onChange={(e) => mudar("numeroOficio", e.target.value)} />}
            </Campo>
            <Campo rotulo="Código do projeto no SICP" dica="Opcional. O número que aparece no endereço da página do projeto.">
              {(p) => (
                <input
                  {...p}
                  className="input"
                  inputMode="numeric"
                  value={v.sicpProjetoId}
                  onChange={(e) => mudar("sicpProjetoId", e.target.value.trim())}
                />
              )}
            </Campo>
            <Campo rotulo="Supervisor do SENAR" dica="Opcional">
              {(p) => <input {...p} className="input" value={v.supervisorNome} onChange={(e) => mudar("supervisorNome", e.target.value)} />}
            </Campo>
            <Campo rotulo="Contato do supervisor" dica="Opcional. Telefone ou e-mail.">
              {(p) => (
                <input {...p} className="input" value={v.supervisorContato} onChange={(e) => mudar("supervisorContato", e.target.value)} />
              )}
            </Campo>
          </div>
        </Secao>

        <MensagemDeFalha falha={falha} />

        <div className="sticky bottom-20 z-20 flex flex-wrap items-center gap-2 rounded-2xl bg-white/95 p-3 shadow-[var(--shadow-pop)] backdrop-blur lg:bottom-4">
          <BotaoCarregando type="submit" pendente={pendente} className="btn btn-primary btn-lg">
            {turma ? "Salvar alterações" : "Criar turma"}
          </BotaoCarregando>
          <Link href={voltar} className="btn btn-ghost btn-lg">
            Cancelar
          </Link>
        </div>
      </form>

      {turma ? <Apagar turma={turma} /> : null}
    </Pagina>
  );
}

/* ---------------- Partes do formulário ---------------- */

function Secao({ titulo, descricao, children }: { titulo: string; descricao?: string; children: ReactNode }) {
  return (
    <section className="card p-5 sm:p-7">
      <h2 className="text-[1.375rem]">{titulo}</h2>
      {descricao ? <p className="hint mt-1">{descricao}</p> : null}
      <div className="mt-5 space-y-5">{children}</div>
    </section>
  );
}

function Horario({
  rotulo,
  inicio,
  fim,
  erro,
  aoMudar,
}: {
  rotulo: string;
  inicio: string;
  fim: string;
  erro?: string;
  aoMudar: (inicio: string, fim: string) => void;
}) {
  const id = useId();
  return (
    <fieldset>
      <legend className="label text-[0.9375rem]">{rotulo}</legend>
      <div className="flex items-center gap-3">
        <label htmlFor={`${id}-i`} className="sr-only">
          {rotulo}: começa
        </label>
        <input
          id={`${id}-i`}
          type="time"
          className="input"
          value={inicio}
          aria-invalid={erro ? true : undefined}
          onChange={(e) => aoMudar(e.target.value, fim)}
        />
        <span className="font-semibold text-ink-3">às</span>
        <label htmlFor={`${id}-f`} className="sr-only">
          {rotulo}: termina
        </label>
        <input
          id={`${id}-f`}
          type="time"
          className="input"
          value={fim}
          aria-invalid={erro ? true : undefined}
          onChange={(e) => aoMudar(inicio, e.target.value)}
        />
      </div>
      {erro ? <p className="field-error">{erro}</p> : null}
    </fieldset>
  );
}

let proximaChave = 1000;

function Gerador({ hoje, aoGerar }: { hoje: string; aoGerar: (dias: DiaDoForm[]) => void }) {
  const [inicio, setInicio] = useState("");
  const [quantidade, setQuantidade] = useState("3");
  const [pularFimDeSemana, setPularFimDeSemana] = useState(true);
  const [periodo, setPeriodo] = useState<Periodo>("inteiro");

  function gerar() {
    const total = Math.max(1, Math.min(60, Number(quantidade) || 1));
    const dias: DiaDoForm[] = [];
    let dia = inicio;
    while (dias.length < total) {
      const semana = diaDaSemana(dia);
      if (!pularFimDeSemana || (semana !== 0 && semana !== 6)) dias.push({ chave: proximaChave++, dia, periodo });
      dia = somarDias(dia, 1);
    }
    aoGerar(dias);
  }

  return (
    <div className="rounded-2xl bg-canvas p-4 sm:p-5">
      <p className="font-bold text-ink">Preencher dias seguidos</p>
      <div className="mt-3 grid gap-4 sm:grid-cols-[1fr_8rem_1fr] sm:items-end">
        <Campo rotulo="Primeiro dia">
          {(p) => <input {...p} type="date" min={hoje} className="input input-sm" value={inicio} onChange={(e) => setInicio(e.target.value)} />}
        </Campo>
        <Campo rotulo="Quantidade de dias">
          {(p) => (
            <input
              {...p}
              className="input input-sm"
              inputMode="numeric"
              value={quantidade}
              onChange={(e) => setQuantidade(e.target.value.replace(/\D/g, "").slice(0, 2))}
            />
          )}
        </Campo>
        <Campo rotulo="Período">
          {(p) => (
            <select {...p} className="input input-sm" value={periodo} onChange={(e) => setPeriodo(e.target.value as Periodo)}>
              <option value="inteiro">Manhã e tarde</option>
              <option value="manha">Somente manhã</option>
              <option value="tarde">Somente tarde</option>
            </select>
          )}
        </Campo>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-3">
        <label className="inline-flex cursor-pointer items-center gap-2 font-semibold text-ink-2">
          <input
            type="checkbox"
            checked={pularFimDeSemana}
            onChange={(e) => setPularFimDeSemana(e.target.checked)}
            className="size-5 accent-brand-600"
          />
          Excluir sábados e domingos
        </label>
        <button type="button" onClick={gerar} disabled={!inicio} className="btn btn-secondary btn-sm">
          Preencher os dias
        </button>
      </div>
    </div>
  );
}

function ListaDeDias({ dias, erro, aoMudar }: { dias: DiaDoForm[]; erro?: string; aoMudar: (dias: DiaDoForm[]) => void }) {
  function trocar(chave: number, mudanca: Partial<DiaDoForm>) {
    aoMudar(dias.map((d) => (d.chave === chave ? { ...d, ...mudanca } : d)));
  }

  function adicionar() {
    const ultimo = [...dias].filter((d) => d.dia).sort((a, b) => a.dia.localeCompare(b.dia)).pop();
    aoMudar([...dias, { chave: proximaChave++, dia: ultimo ? somarDias(ultimo.dia, 1) : "", periodo: ultimo?.periodo ?? "inteiro" }]);
  }

  return (
    <div>
      <p className="label text-[0.9375rem]">Dias de aula</p>
      {dias.length === 0 ? (
        <p className="text-ink-3">Nenhum dia cadastrado. Use “Preencher dias seguidos” ou adicione os dias individualmente.</p>
      ) : (
        <ol className="space-y-2">
          {dias.map((d, i) => (
            <li key={d.chave} className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
              <span className="w-14 shrink-0 text-[0.9375rem] font-bold text-ink-3">Dia {i + 1}</span>
              <label className="sr-only" htmlFor={`dia-${d.chave}`}>
                Data do dia {i + 1}
              </label>
              <input
                id={`dia-${d.chave}`}
                type="date"
                className="input input-sm min-w-0 flex-1 sm:max-w-52"
                value={d.dia}
                onChange={(e) => trocar(d.chave, { dia: e.target.value })}
              />
              <label className="sr-only" htmlFor={`periodo-${d.chave}`}>
                Período do dia {i + 1}
              </label>
              <select
                id={`periodo-${d.chave}`}
                className="input input-sm min-w-0 flex-1 sm:max-w-48"
                value={d.periodo}
                onChange={(e) => trocar(d.chave, { periodo: e.target.value as Periodo })}
              >
                <option value="inteiro">Manhã e tarde</option>
                <option value="manha">Somente manhã</option>
                <option value="tarde">Somente tarde</option>
              </select>
              <button
                type="button"
                onClick={() => aoMudar(dias.filter((x) => x.chave !== d.chave))}
                className="grid size-11 shrink-0 place-items-center rounded-xl text-ink-3 hover:bg-red-50 hover:text-red-700"
                aria-label={`Remover o dia ${i + 1}`}
              >
                <X className="size-5" aria-hidden />
              </button>
            </li>
          ))}
        </ol>
      )}
      {erro ? <p className="field-error">{erro}</p> : null}
      <button type="button" onClick={adicionar} className="btn btn-ghost btn-sm mt-2 -ml-2">
        <Plus className="size-4" aria-hidden />
        Adicionar dia
      </button>
    </div>
  );
}

function Apagar({ turma }: { turma: Turma }) {
  const dados = useDados();
  const router = useRouter();
  const { tirarTurma } = usePainel();
  const [confirmando, setConfirmando] = useState(false);
  const { executar, pendente, falha } = useAcao();
  const temInscricoes = daTurma(turma.id, dados.inscricoes).length > 0;

  async function apagar() {
    await executar(async () => {
      const r = await apiEquipe.excluirTurma(turma.id);
      if (!r.ok) return r;
      tirarTurma(turma.id);
      router.push("/sindicato/turmas");
      return null;
    });
  }

  return (
    <section className="mt-12 border-t border-line pt-8" aria-labelledby="apagar">
      <h2 id="apagar" className="text-xl">
        Excluir turma
      </h2>
      {temInscricoes ? (
        <p className="mt-1 text-ink-2">
          Turmas com inscrições não podem ser excluídas. Para encerrar esta turma, altere a situação para Cancelada.
        </p>
      ) : (
        <>
          <p className="mt-1 text-ink-2">A turma será removida do painel e do site. Esta ação não pode ser desfeita.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {confirmando ? (
              <>
                <BotaoCarregando pendente={pendente} onClick={() => void apagar()} className="btn btn-danger">
                  Confirmar exclusão
                </BotaoCarregando>
                <button type="button" onClick={() => setConfirmando(false)} className="btn btn-ghost">
                  Cancelar
                </button>
              </>
            ) : (
              <button type="button" onClick={() => setConfirmando(true)} className="btn btn-danger">
                Excluir turma
              </button>
            )}
          </div>
          <MensagemDeFalha falha={falha} className="mt-4" />
        </>
      )}
    </section>
  );
}
