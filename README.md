# Cursos SENAR-SP — Sindicato Rural de São José dos Campos

Site de inscrição nos cursos gratuitos do **SENAR-SP** organizados pelo **Sindicato Rural de São José dos Campos**, e painel da equipe do sindicato para cuidar das turmas, da presença, dos certificados e da prestação de contas no SICP.

Piloto do produto **Guava Campo**.

## Como funciona

**Aluno (sem login, sem senha).** Escolhe a turma no celular e se inscreve com nome, CPF, data de nascimento, WhatsApp e categoria (produtor, trabalhador ou familiar). Depois consulta tudo em **Minhas inscrições** com CPF e data de nascimento; o celular guarda o acesso por 180 dias. O certificado é baixado na mesma página.

**Equipe do sindicato (login Google).** Entra em `/sindicato` com a conta Google. Só entra quem estiver em `ADMIN_EMAILS`. O painel tem:

- **Início**: o que falta resolver hoje (inscrições para confirmar, presença para lançar, certificados, prazo da prestação de contas) e a agenda de turmas.
- **Turmas**: criar e editar turmas com dias, horários (1º e 2º período, como no SICP), vagas, local e dados do projeto no SICP.
- **Turma**: inscritos por ordem de prioridade, presença por período, aprovação do instrutor, certificados (PDF oficial do SENAR ou provisório) e o passo a passo da prestação de contas com a data limite (20 dias depois do último dia de aula).
- **Inscrições** e **Alunos**: confirmar vagas, lista de espera, aviso pelo WhatsApp com mensagem pronta, cadastro e importação de planilha.
- Planilhas em CSV que abrem direto no Excel: inscritos, quadro de frequência e lista de alunos. Lista de presença pronta para imprimir.

**O sistema não acessa o SICP.** Nada é enviado ao SENAR automaticamente: o painel organiza os dados e a equipe lança no SICP.

### Regras do SENAR-SP aplicadas

- Certificado só com 100% de presença e aprovação do instrutor. Quem evade fica reprovado.
- Cada dia tem até dois períodos (manhã e tarde); a presença conta por período.
- A mesma pessoa faz o mesmo curso uma vez só, e não pode estar em duas turmas no mesmo dia.
- Prioridade na fila: produtor, depois familiar, depois trabalhador; empate pela ordem de inscrição.
- Prestação de contas: até 20 dias depois do último dia de aula, só para turmas confirmadas.

## Modos

| Modo | Quando | O que acontece |
| --- | --- | --- |
| Produção | `FIREBASE_SERVICE_ACCOUNT` configurada | Dados no Firestore. Equipe entra com Google. |
| Demonstração | No computador (`npm run dev`), nas prévias do Netlify ou com `DEMO_MODE=1` | Pessoas e turmas fictícias, em memória, sem login. |
| Desligado | Produção sem Firebase | O site não recebe inscrições, para não guardar dado real em lugar provisório. |

## Páginas

| Endereço | O que é |
| --- | --- |
| `/` | Turmas abertas e como funciona |
| `/inscricao/[turma]` | Inscrição na turma |
| `/minhas-inscricoes` | Consulta do aluno e certificados |
| `/politica-de-privacidade`, `/politica-de-cookies` | LGPD |
| `/sindicato` | Painel da equipe (`/turmas`, `/turmas/nova`, `/turmas/[id]`, `/inscricoes`, `/alunos`) |
| `/api/*` | APIs públicas (turmas, inscrição, consulta) e da equipe (`/api/admin/*`) |

## Código

```
app/(site)/            Páginas públicas
app/sindicato/         Painel da equipe
app/api/               APIs (o navegador nunca fala direto com o banco)
components/aluno/      Inscrição e Minhas inscrições
components/painel/     Telas do painel
components/site/       Cabeçalho, rodapé, cartão de turma
lib/business-rules.ts  Regras do SENAR-SP (frequência, prioridade, prazos)
lib/painel.ts          Contas e textos do painel (pendências, quadro, mensagens)
lib/planilha.ts        CSV para Excel e importação de planilha
lib/validation.ts      CPF, telefone, datas
lib/server/            Serviços, repositórios (Firestore e memória), login da equipe e acesso do aluno
firebase/              Regras e índices do Firestore
```

## Rodar no computador

Precisa de Node 22.

```bash
npm install
npm run dev
```

Abra `http://localhost:3000`. Sem variáveis, roda em demonstração. O painel fica em `http://localhost:3000/sindicato`.

Verificações:

```bash
npm run lint
npm test
npm run build
```

## Colocar no ar

### 1. Firebase

1. No Console do Firebase, projeto `guava-campo` (veja `.firebaserc`):
   - **Firestore Database**: criar o banco (região `southamerica-east1`).
   - **Authentication > Sign-in method**: ligar o provedor **Google**.
   - **Authentication > Settings > Authorized domains**: incluir o domínio do site no Netlify.
2. **Configurações do projeto > Contas de serviço > Gerar nova chave privada**. O arquivo JSON vai para a variável `FIREBASE_SERVICE_ACCOUNT` no Netlify. Não guarde esse arquivo no repositório nem mande por chat.
3. Publicar as regras (tudo fechado para o navegador; o servidor usa o Admin SDK):

   ```bash
   firebase deploy --only firestore:rules,firestore:indexes
   ```

4. Apagar dados velhos de limite de tentativas automaticamente (política de TTL no campo `apagarEm` da coleção `tentativas`):

   ```bash
   gcloud firestore fields ttls update apagarEm --collection-group=tentativas --enable-ttl --project=guava-campo
   ```

5. **Se as Cloud Functions da versão antiga foram publicadas, apague.** Elas recalculam a frequência com a regra velha (80%) e estragam os dados novos:

   ```bash
   firebase functions:list
   firebase functions:delete derivarInscricao atualizarVagasDaTurma concluirComCertificado --region southamerica-east1
   ```

### 2. Netlify

1. Repositório conectado; build `npm run build` (o `netlify.toml` fixa Node 22).
   - O build usa o webpack (`next build --webpack`). Com o Turbopack, o `firebase-admin` fica num link com nome trocado que o Netlify não leva para o servidor, e toda rota que usa o Firebase cai com "Internal Server Error".
   - O login da equipe é conferido com a biblioteca `jose`, e não com `firebase-admin/auth`: esse módulo carrega uma dependência só ESM (`jose` 6, via `jwks-rsa`) que as funções do Netlify não conseguem abrir com `require`. Não volte a importar `firebase-admin/auth` no servidor.
2. Em **Site configuration > Environment variables**, cadastre as variáveis do `.env.example`. `FIREBASE_SERVICE_ACCOUNT` e `SESSION_SECRET` como secretas e **só no contexto Production**.
   - Cole o JSON da conta de serviço como está, sem base64: as funções do Netlify aceitam até 4 KB de variáveis no total.
3. Prévias de pull request rodam em demonstração, com dados fictícios, mesmo que a chave do Firebase esteja disponível para elas.
4. Depois de publicar, abra `/api/saude`. Ele mostra se a chave do Firebase foi aceita, se o banco responde e se `SESSION_SECRET` e `ADMIN_EMAILS` estão cadastrados, sem exibir nenhum valor. Em caso de erro, o campo `codigo` indica a causa (por exemplo, `app/invalid-credential` para chave colada errada, `5` ou `NOT_FOUND` para banco não criado). Com a chave inválida, o campo `formato` mostra quantos caracteres foram colados e como o valor começa e termina, para achar uma chave cortada ou colada pela metade sem expor o conteúdo.

## Dados pessoais

O site guarda dados de alunos (LGPD). Nunca coloque no repositório planilhas de alunos, CPFs reais, páginas salvas do SICP ou chaves de acesso. As políticas de privacidade e de cookies estão no próprio site.
