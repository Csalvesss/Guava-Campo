---
name: design-guava-campo
description: Padrões de design, textos e validação do Guava Campo (site de inscrições nos cursos do SENAR-SP e painel do Sindicato Rural de São José dos Campos). Use sempre que for criar, alterar ou revisar uma tela, um componente, um estilo, um texto visível, uma mensagem de erro ou um modelo de mensagem de WhatsApp deste projeto.
---

# Design do Guava Campo

Este projeto é entregue a um cliente institucional: o Sindicato Rural de São José dos Campos, que organiza turmas dos cursos do SENAR-SP (Sistema FAESP). Tudo o que aparece na tela será visto pelo Sindicato e pelos participantes. Trate cada texto e cada tela como material oficial do Sindicato.

## Público

- **Participantes dos cursos:** produtores rurais, trabalhadores rurais e familiares. Muitos têm pouca familiaridade com sites e formulários e acessam principalmente pelo celular. Não fazem login: a consulta é feita com CPF e data de nascimento.
- **Equipe do Sindicato:** usa o painel (`/sindicato`) com login Google para gerir turmas, inscrições, frequência, certificados e a prestação de contas no SICP.

## Como usar as outras skills de design

1. **Antes de criar ou redesenhar** uma tela, leia esta skill e a `frontend-design`. Esta skill é o briefing do cliente: onde ela fixa uma direção (cores, fontes, tom, regras abaixo), ela prevalece. Use a `frontend-design` para as decisões que este briefing deixa em aberto e para a autocrítica.
2. **Antes de entregar**, rode a `web-design-guidelines` sobre os arquivos alterados e corrija o que ela apontar, respeitando as exceções da seção "Ajustes às regras da Vercel".
3. **Valide com capturas de tela** (seção "Validação") e envie as telas ao usuário antes de publicar.

## Sistema visual

Tokens em `app/globals.css` (bloco `@theme`); fontes em `app/layout.tsx`.

- **Fundo claro:** `canvas` #f5f7f4, superfícies brancas.
- **Verde da marca** (`brand-*`): ações principais em `brand-600` #087a3d, títulos em `brand-950` #032816.
- **Amarelo de destaque** (`accent-*`): `accent-400` #f2b300 para a ação de maior destaque da página e para o foco do teclado. Use com moderação.
- **Texto:** `ink` #12201a, `ink-2` #3c4a43, `ink-3` #5f6d66.
- **WhatsApp:** `zap` #25d366 com texto `zap-ink`, só para os botões de atendimento.
- **Fontes:** Fraunces nos títulos (h1–h3) e Figtree no texto e na interface. Não introduza outras famílias.
- **Tamanhos generosos:** corpo de 17px, campos de 18px, botões com no mínimo 48px de altura (`.btn`) e 56px nas ações principais (`.btn-lg`).
- **Componentes prontos:** `.btn` com `.btn-primary`, `.btn-accent`, `.btn-secondary`, `.btn-ghost`, `.btn-zap` e `.btn-danger`. Também existem `.card` (branco, sem contorno, separado por sombra), `.status` (situação em texto colorido com um ponto), `.input`, `.label`, `.hint`, `.field-error`, `.link` e `.prose-simples`. Reutilize-os em vez de criar variações.
- **Mobile-first:** desenhe e confira primeiro em 390px de largura. Depois confira no computador.

## Regras do cliente (não negociáveis)

- **Nada de borda ou contorno em volta de texto:** sem pílulas, chips, badges, etiquetas com contorno nem "eyebrows" acima dos títulos. Para mostrar situação, use `.status`, que é texto colorido com um ponto.
- **Nada de setas dentro de botões ou links:** nem ícone de seta nem "→" no texto. Ícones em botões só quando identificam a ação (por exemplo, o balão do WhatsApp ou o documento do certificado).
- **Visual que não pareça gerado por IA:** evite os padrões listados na `frontend-design` (cartões idênticos para tudo, rótulos em CAIXA ALTA, gradientes decorativos, numeração 01/02/03 sem sequência real). Não crie novas linhas de metadados no formato "A · B · C". Prefira frases curtas ou quebras de linha.

## Textos

- **Tom institucional:** claro, formal e cordial, como um comunicado oficial do Sindicato. O Sindicato fala como "o Sindicato Rural" ou na primeira pessoa do plural ("Utilizamos cookies…"). O participante é tratado por "você" ou por verbos no imperativo ("Informe o CPF").
- **Proibido:**
  - argumentos de venda sobre o meio ("pelo celular", "leva 2 minutos", "não precisa de senha", "sem senha");
  - interjeições e frases de efeito ("Pronto!", "E agora?", "Oba");
  - gírias, emojis e exclamações.
- **Vocabulário único em todo o sistema:**
  - Fazer inscrição
  - Consultar inscrição
  - Minhas inscrições
  - Atendimento pelo WhatsApp
  - Sindicato Rural
  - SENAR-SP
  - participante
  - turma
  - vaga
  - lista de espera
  - certificado
  - fazer o download

  Uma ação mantém o mesmo nome em todo o fluxo.
- **Mensagens de erro:** dizem o que aconteceu e como resolver, sem pedir desculpas ("CPF inválido. Verifique os números informados.").
- **Caixa de frase:** só a primeira letra maiúscula em títulos e botões ("Fazer inscrição", não "Fazer Inscrição").
- **Tipografia:**
  - aspas curvas “ ” em vez de aspas retas;
  - reticências "…" em estados de carregamento ("Enviando…");
  - telefone e valores sem quebra no meio (veja `semQuebra` em `lib/server/services-publico.ts`).
- **Datas, horários e números:** use os formatadores de `lib/format.ts` e `lib/dates.ts`.
- **Mensagens de WhatsApp do painel** (`lib/painel.ts`): comece com `saudacaoDoSindicato(nome)` e mantenha o mesmo tom formal.
- **Políticas de privacidade e de cookies:** linguagem técnica e jurídica, citando a LGPD (Lei nº 13.709/2018). Qualquer mudança nelas deve ser sinalizada ao usuário para revisão jurídica.

## Ajustes às regras da Vercel

A `web-design-guidelines` foi escrita para interfaces em inglês. Neste projeto:

- **Title Case:** não se aplica. Em português, use caixa de frase.
- **"Second person; avoid first person":** textos institucionais podem usar a primeira pessoa do plural do Sindicato.
- **Placeholders terminados em "…":** não se aplica a placeholders que mostram um formato (`000.000.000-00`, `dd/mm/aaaa`, `(12) 99999-9999`).
- **`autocomplete`:** use valores semânticos que ajudam o participante a preencher (`name`, `bday`, `tel-national`, `address-level2`). O CPF fica com `off`.

## Dados pessoais na interface

- Páginas públicas nunca exibem CPF, data de nascimento ou telefone de outras pessoas.
- Capturas de tela, exemplos e testes usam somente os dados fictícios do modo demonstração.

## Validação antes de entregar

1. Rode `npx tsc --noEmit`, `npx eslint .`, `npm test` e `npm run build`.
2. Suba o servidor em modo demonstração (`npx next dev`) e faça capturas com o Playwright:
   - celular emulado (`devices['iPhone 13']`);
   - computador em 1440×900 com `deviceScaleFactor: 2`.

   Para conferir uma tela longa, recorte em partes em vez de reduzir a imagem.
3. Leia cada texto visível nas capturas com o olhar do Sindicato: tom, ortografia, quebras de linha, alinhamento de ícones e textos cortados.
4. Envie as telas ao usuário e aguarde a validação antes de publicar (merge).
