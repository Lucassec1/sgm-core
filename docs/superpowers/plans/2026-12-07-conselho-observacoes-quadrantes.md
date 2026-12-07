# Conselho: observações por equipe e aba Quadrantes — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Na montagem vista pelo Conselho: pessoas organizadas uma por linha, observação por equipe
(além da geral), autor apaga a própria, e aba Quadrantes só pra baixar. A paróquia vê a observação
de equipe no card, no drawer e no card geral.

**Architecture:** `ObservacaoMontagem.equipeId` opcional (null = montagem inteira). `ConselhoService`
ganha apagar + log (R9) e rotas de quadrantes que reaproveitam o `QuadrantesService`. No client, o
agrupamento por equipe é feito em cima da mesma lista de observações (sem rota nova pra paróquia).

**Tech Stack:** NestJS + Prisma (server, Jest), Next.js + TanStack Query + shadcn (client, Vitest),
Playwright (E2E).

**Spec:** `docs/superpowers/specs/2026-12-07-conselho-montagem-observacoes-quadrantes-design.md`

## Global Constraints

- R8: Conselho só lê a montagem; nome da observação vem da conta logada (nunca do body); quadrantes só download.
- R7: rotas novas de Conselho não aceitam `paroquiaId`; rotas da paróquia continuam filtrando pelo token.
- R9: criar e apagar observação gravam `LogAtividade` (`CRIOU_OBSERVACAO` / `APAGOU_OBSERVACAO`; detalhes = nome da equipe ou `Montagem`).
- Apagar observação de outra pessoa ou de outra montagem → `NotFoundException` (não 403).
- Migration só aditiva (coluna nullable + índice); nenhum backfill.
- Sem `window.confirm` — confirmação inline ("Apagar esta observação?" Sim / Cancelar).
- Textos de tela em português, como no restante do app; `aria-label` no botão de anotação: `Observações da equipe <nome>`.

## Review Focus

- Texto só com espaços: server recusa (400) — `IsNotEmpty` sozinho deixa passar `"   "`. Teste na Task 1.
- Apagar a mesma observação duas vezes (duplo clique / outra aba): a segunda responde 404, sem 500. Teste na Task 1.
- Conta de Conselho sem `nome`: log usa `Conselho`, não `null`/`undefined`. Teste na Task 1.
- Download de quadrante passando id de outra montagem pela rota do Conselho → 404. Teste na Task 2.
- Equipe sem nenhuma observação: card da paróquia não mostra ícone e o drawer não mostra a seção vazia. Teste na Task 5.

---

### Task 1: Observação por equipe, apagar e log (server)

**Files:**

- Modify: `server/prisma/schema.prisma` (model `ObservacaoMontagem`, model `Equipe`)
- Create: `server/prisma/migrations/<timestamp>_observacao_equipe/migration.sql` (via `npx prisma migrate dev --name observacao_equipe`)
- Modify: `server/src/modules/conselho/dto/create-observacao.dto.ts`
- Modify: `server/src/modules/conselho/conselho.service.ts`
- Modify: `server/src/modules/conselho/conselho-montagens.controller.ts`
- Modify: `server/src/modules/conselho/conselho.module.ts` (importa `MontagemModule`)
- Modify: `server/src/modules/montagem/resumo-montagem.service.ts:25-32` (select inclui `equipeId` e `equipe`)
- Test: `server/src/modules/conselho/conselho.service.spec.ts`

**Interfaces:**

- Produces (HTTP):
  - `GET /conselho/montagens/:id/observacoes` → `{ id, texto, createdAt, equipeId: string|null, equipe: {id,nome,slug}|null, usuario: {nome}, minha: boolean }[]`, mais recentes primeiro.
  - `POST /conselho/montagens/:id/observacoes` body `{ texto: string, equipeId?: string }`.
  - `DELETE /conselho/montagens/:id/observacoes/:observacaoId` → 204.
  - `GET /montagens/:id/observacoes` (paróquia) passa a trazer `equipeId` e `equipe`.
- Produces (service):
  - `listarObservacoes(montagemId: string, usuarioId: string)`
  - `criarObservacao(montagemId: string, usuarioId: string, dto: CreateObservacaoDto)`
  - `apagarObservacao(montagemId: string, observacaoId: string, usuarioId: string): Promise<void>`
- `ConselhoService` constructor: `(prisma: PrismaService, logAtividade: LogAtividadeService, quadrantes: QuadrantesService)` (o terceiro é usado na Task 2; injete já aqui pra não mexer no construtor duas vezes).

- [ ] **Step 1: Schema + migration**

`ObservacaoMontagem`: `equipeId String?`, `equipe Equipe? @relation(fields: [equipeId], references: [id])`, `@@index([equipeId])`. `Equipe`: `observacoes ObservacaoMontagem[]`.
Run (em `/server`): `npx prisma migrate dev --name observacao_equipe`
Expected: migration criada só com `ADD COLUMN "equipeId" TEXT`, FK e índice.

- [ ] **Step 2: Testes que falham** (`conselho.service.spec.ts`; o mock ganha `equipe.findUnique`, `observacaoMontagem.findUnique`/`delete`, `usuario.findUnique`, e `logAtividade = { registrar: jest.fn() }`; construtor `new ConselhoService(prisma, logAtividade, quadrantes)`)

```ts
describe('criarObservacao', () => {
  it('grava equipeId quando informado e registra CRIOU_OBSERVACAO com o nome da equipe', ...)
  //   create chamado com data { montagemId, usuarioId, texto, equipeId: 'eq-1' }
  //   logAtividade.registrar chamado com (MONTAGEM_ID, 'Fulana', 'CRIOU_OBSERVACAO', 'Eq. de Canto')
  it('sem equipeId grava null e o log diz "Montagem"', ...)
  it('equipe inexistente → BadRequestException', ...)          // equipe.findUnique → null
  it('usuário sem nome: log usa "Conselho"', ...)               // usuario.findUnique → { nome: null }
});
describe('listarObservacoes', () => {
  it('marca minha=true só nas observações do usuário logado', ...)
  //   findMany → [{ id:'o1', usuarioId:'u1' }, { id:'o2', usuarioId:'u2' }]; listar(MONTAGEM_ID,'u1')
  //   → [{ id:'o1', minha:true, ... }, { id:'o2', minha:false, ... }] e sem `usuarioId` exposto? (pode manter; não é dado sensível)
});
describe('apagarObservacao', () => {
  it('apaga a própria e registra APAGOU_OBSERVACAO', ...)
  it('observação de outro usuário → NotFoundException e delete não é chamado', ...)
  it('observação de outra montagem → NotFoundException', ...)
  it('já apagada (findUnique → null) → NotFoundException', ...)
});
```

E no spec do DTO (ou no mesmo arquivo, via `validate` do class-validator): `texto: '   '` → erro de validação.

- [ ] **Step 3: Rodar e ver falhar**

Run (em `/server`): `npx jest src/modules/conselho`
Expected: FAIL (assinaturas novas inexistentes).

- [ ] **Step 4: Implementar**

- DTO: `texto` com `@IsString() @Matches(/\S/, { message: 'Escreva a observação' })`; `equipeId` com `@IsOptional() @IsUUID()`.
- `criarObservacao`: `obterMontagem`; se `dto.equipeId`, `prisma.equipe.findUnique` → senão `BadRequestException('Equipe não encontrada')`; cria com include `{ usuario: { select: { nome: true } }, equipe: { select: { id, nome, slug } } }`; log com `usuario.nome ?? 'Conselho'`.
- `listarObservacoes`: mesmo include; mapeia `minha: o.usuarioId === usuarioId`.
- `apagarObservacao`: `findUnique`; se não existe, ou `montagemId` diferente, ou `usuarioId` diferente → `NotFoundException('Observação não encontrada')`; `delete`; log `APAGOU_OBSERVACAO`.
- Controller: passa `req.user.id` no listar; `@Delete(':id/observacoes/:observacaoId') @HttpCode(204)`.
- `ConselhoModule`: `imports: [MontagemModule]`; `MontagemModule.exports` ganha `QuadrantesService`.
- `ResumoMontagemService.listarObservacoes`: select ganha `equipeId: true, equipe: { select: { id: true, nome: true, slug: true } }`.

- [ ] **Step 5: Rodar e ver passar**

Run (em `/server`): `npx jest src/modules/conselho src/modules/montagem && npx tsc --noEmit && npx eslint src/modules/conselho`
Expected: PASS, sem erros.

- [ ] **Step 6: Commit**

`git commit -m "feat(server): observação do Conselho por equipe, autor apaga a própria, log R9"`

---

### Task 2: Quadrantes na rota do Conselho (server)

**Files:**

- Modify: `server/src/modules/conselho/conselho-montagens.controller.ts`
- Modify: `server/src/modules/conselho/conselho.service.ts`
- Test: `server/src/modules/conselho/conselho.service.spec.ts`

**Interfaces:**

- Consumes: `QuadrantesService.listar(montagemId)`, `QuadrantesService.paraDownload(montagemId, id) → { registro, stream }` (já existem).
- Produces (HTTP): `GET /conselho/montagens/:id/quadrantes` → `QuadranteArquivo[]`; `GET /conselho/montagens/:id/quadrantes/:quadranteId/download` → PDF com `Content-Type` e `Content-Disposition: attachment; filename="<nomeOriginal url-encoded>"` (igual ao `QuadrantesController.download`).
- Produces (service): `listarQuadrantes(montagemId: string)`, `baixarQuadrante(montagemId: string, quadranteId: string)`.

- [ ] **Step 1: Testes que falham**

```ts
describe('quadrantes', () => {
  it('listarQuadrantes confere a montagem e delega pro QuadrantesService.listar', ...)
  it('listarQuadrantes de montagem inexistente → NotFoundException, sem chamar listar', ...)
  it('baixarQuadrante delega pro paraDownload(montagemId, quadranteId)', ...)
  it('baixarQuadrante com id de outra montagem propaga NotFoundException', ...) // paraDownload rejeita
});
```

- [ ] **Step 2: Rodar e ver falhar** — `npx jest src/modules/conselho` → FAIL.

- [ ] **Step 3: Implementar** os dois métodos (chamam `obterMontagem` antes) e as duas rotas; o download usa `@Res({ passthrough: true })` + `StreamableFile`, como o controller da paróquia. Rotas de quadrantes da paróquia não mudam.

- [ ] **Step 4: Rodar e ver passar** — `npx jest src/modules/conselho && npx tsc --noEmit` → PASS.

- [ ] **Step 5: Commit** — `git commit -m "feat(server): Conselho lista e baixa quadrantes da montagem (só leitura)"`

---

### Task 3: Observações no client do Conselho (api, hooks, item, sheet, painel)

**Files:**

- Modify: `client/lib/types.ts` (`ObservacaoConselho`)
- Modify: `client/lib/api/conselho.ts`
- Modify: `client/lib/hooks/use-conselho.ts`
- Create: `client/components/conselho/observacao-item.tsx`
- Create: `client/components/conselho/observacoes-equipe-sheet.tsx`
- Create: `client/components/conselho/observacoes-montagem-panel.tsx` (o `ObservacoesPanel` que hoje está dentro da página, movido e filtrado)
- Test: `client/components/conselho/observacoes-equipe-sheet.test.tsx`, `client/components/conselho/observacoes-montagem-panel.test.tsx`

**Interfaces:**

- Consumes: HTTP da Task 1 e 2.
- Produces:
  - `ObservacaoConselho = { id; texto; createdAt; usuario: { nome: string|null }; equipeId?: string|null; equipe?: { id: string; nome: string; slug: string } | null; minha?: boolean }`
  - api: `conselhoListObservacoes(montagemId): Promise<ObservacaoConselho[]>`, `conselhoCriarObservacao(montagemId, data: { texto: string; equipeId?: string })`, `conselhoApagarObservacao(montagemId, observacaoId)`, `conselhoListQuadrantes(montagemId): Promise<QuadranteArquivo[]>`, `conselhoQuadranteDownloadUrl(montagemId, id): string` (`${API_URL}/conselho/montagens/${montagemId}/quadrantes/${id}/download`)
  - hooks: `useCriarObservacao(montagemId)` com `mutate({ texto, equipeId? })`; `useApagarObservacao(montagemId)` com `mutate(observacaoId)`; `useConselhoQuadrantes(montagemId)`. Os dois de escrita invalidam `['conselho','montagens',montagemId,'observacoes']`.
  - `<ObservacaoItem observacao={ObservacaoConselho} onApagar?={() => void} apagando?={boolean} />` — texto, autor (`nome ?? 'Conselho'`), data curta; "Apagar" só quando `onApagar` vem; confirmação inline.
  - `<ObservacoesEquipeSheet montagemId equipe={{id,nome,slug}} observacoes={ObservacaoConselho[]} open onOpenChange />`
  - `<ObservacoesMontagemPanel montagemId observacoes={ObservacaoConselho[]} isLoading />` — mostra só `equipeId == null`; se houver de equipe, linha "Também há N observações em equipes" (N=1: "Também há 1 observação em equipe").

- [ ] **Step 1: Testes que falham** (Vitest + Testing Library; mocke `@/lib/hooks/use-conselho` como nos testes existentes de componentes)

```ts
// observacoes-equipe-sheet.test.tsx
it('envia a observação com o equipeId da equipe aberta'); // mutate({ texto:'Rever coordenação', equipeId:'eq-1' })
it('mostra Apagar só nas observações com minha=true');
it('Apagar pede confirmação inline e só então chama o mutate'); // clica Apagar → "Apagar esta observação?" → Sim → mutate('o1')
it('Cancelar fecha a confirmação sem apagar');
// observacoes-montagem-panel.test.tsx
it('lista só as observações sem equipe');
it('avisa "Também há 2 observações em equipes" quando houver');
it('envia sem equipeId'); // mutate({ texto })
```

- [ ] **Step 2: Rodar e ver falhar** — (em `/client`) `npx vitest run components/conselho` → FAIL.

- [ ] **Step 3: Implementar** tipos, api, hooks e os três componentes. Placeholder do campo do sheet: `Nova observação sobre esta equipe…`; do painel: o atual (`Deixar uma observação ou sugestão pra essa montagem…`, o E2E depende dele). Botões: `Enviar observação` nos dois (toast `Observação registrada.` como hoje); apagar com toast `Observação apagada.`.

- [ ] **Step 4: Rodar e ver passar** — `npx vitest run components/conselho && npx tsc --noEmit` → PASS.

- [ ] **Step 5: Commit** — `git commit -m "feat(client): observações do Conselho por equipe e apagar a própria"`

---

### Task 4: Tela do Conselho — abas, bloco de equipe e quadrantes

**Files:**

- Create: `client/components/conselho/bloco-equipe-conselho.tsx`
- Modify: `client/components/montagem/quadrantes-section.tsx` (prop `fonte`)
- Modify: `client/app/(conselho)/conselho/montagem/[id]/page.tsx`
- Test: `client/components/conselho/bloco-equipe-conselho.test.tsx`

**Interfaces:**

- Consumes: Task 3 (`ObservacoesEquipeSheet`, `ObservacoesMontagemPanel`, `useConselhoObservacoes`, `useConselhoQuadrantes`, `conselhoQuadranteDownloadUrl`); `jovensDaVaga`, `nomeAlocacao` de `@/lib/montagem`; `AlocacaoStatusBadge`.
- Produces:
  - `<BlocoEquipeConselho vagas={(VagaMontagem & { alocacoes: Alocacao[] })[]} totalObservacoes={number} onAbrirObservacoes={() => void} />`
  - `QuadrantesSection` ganha `fonte?: 'paroquia' | 'conselho'` (default `'paroquia'`). Com `'conselho'`: lê `useConselhoQuadrantes`, link usa `conselhoQuadranteDownloadUrl`, sem enviar/remover, e o vazio diz `A paróquia ainda não anexou quadrantes a este encontro.`

- [ ] **Step 1: Testes que falham**

```ts
it('mostra uma pessoa por linha com o status de cada uma');
it('recusado/desistiu/substituído vão pro fim do cargo, esmaecidos, e não contam no preenchimento');
//   vaga 1 casal + 2 rapazes; alocações: ACEITO, RASCUNHO, RECUSADO → cabeçalho "2/3"
it('mostra "1 vaga a confirmar" quando falta gente'); // plural: "2 vagas a confirmar"
it('botão de anotação tem aria-label "Observações da equipe Eq. de Canto" e mostra a contagem');
```

- [ ] **Step 2: Rodar e ver falhar** — `npx vitest run components/conselho/bloco-equipe-conselho` → FAIL.

- [ ] **Step 3: Implementar**
  - Bloco: cabeçalho (ícone, nome, `ocupadas/total`, botão `StickyNote` com contagem quando > 0); por cargo (ordem do catálogo) subtítulo `text-xs uppercase` e linhas `nome — AlocacaoStatusBadge`. Inativos = `RECUSADO | DESISTIU | SUBSTITUIDO`, `opacity-60`, no fim. Total = `quantidadeCasais + jovensDaVaga(v)` somado.
  - Página: `Tabs` com `Encontro` (grid 2 colunas de `BlocoEquipeConselho` + `ObservacoesMontagemPanel` no fim) e `Quadrantes` (`<QuadrantesSection montagemId={id} fonte="conselho" />`); estado `equipeAbertaId` controla um `ObservacoesEquipeSheet`. Observações carregadas uma vez na página e repassadas (contagem por equipe = filtro por `equipeId`).

- [ ] **Step 4: Rodar e ver passar** — `npx vitest run && npx tsc --noEmit && npx eslint app components lib` → PASS.

- [ ] **Step 5: Commit** — `git commit -m "feat(client): montagem do Conselho com uma pessoa por linha, anotação por equipe e aba Quadrantes"`

---

### Task 5: Paróquia vê as observações de equipe

**Files:**

- Modify: `client/components/montagem/equipe-card.tsx` (prop `totalObservacoes?: number`)
- Modify: `client/components/montagem/equipe-drawer.tsx` (prop `observacoes?: ObservacaoConselho[]`)
- Modify: `client/components/montagem/observacoes-conselho-card.tsx` (etiqueta da equipe)
- Modify: `client/app/(app)/montagem/[id]/page.tsx` (usa `useObservacoesConselho` e repassa por equipe)
- Test: `client/components/montagem/observacoes-conselho-card.test.tsx`, `client/components/montagem/equipe-card.test.tsx` (novo)

**Interfaces:**

- Consumes: `ObservacaoConselho` com `equipe` (Task 3); `GET /montagens/:id/observacoes` com `equipe` (Task 1).
- Produces: `EquipeCard` com ícone `StickyNote` + número e `title="N observações do Conselho"` (1: `1 observação do Conselho`) quando `totalObservacoes > 0`; `EquipeDrawer` com seção "Observações do Conselho" no topo (reaproveita a apresentação de `Observacao` do card geral — exporte-a do `observacoes-conselho-card.tsx`) quando `observacoes.length > 0`.

- [ ] **Step 1: Testes que falham**

```ts
// equipe-card.test.tsx
it('mostra o ícone com a contagem e o title quando há observações');
it('sem observações não mostra o ícone');
// observacoes-conselho-card.test.tsx
it('observação de equipe mostra o nome da equipe antes do texto');
it('observação geral não mostra etiqueta');
```

- [ ] **Step 2: Rodar e ver falhar** — `npx vitest run components/montagem/equipe-card components/montagem/observacoes-conselho-card` → FAIL.

- [ ] **Step 3: Implementar** as três mudanças e o repasse na página (agrupa uma vez com `Map<equipeId, ObservacaoConselho[]>`).

- [ ] **Step 4: Rodar e ver passar** — `npx vitest run && npx tsc --noEmit` → PASS.

- [ ] **Step 5: Commit** — `git commit -m "feat(client): paróquia vê a observação do Conselho no card e no drawer da equipe"`

---

### Task 6: E2E e verificação final

**Files:**

- Modify: `e2e/conselho.spec.ts`

- [ ] **Step 1: Novo teste** `Conselho anota numa equipe, paróquia vê no card e no drawer, Conselho apaga` (mesmo padrão do teste existente: cria montagem pela API com `paroquia2`):
  - Conselho abre `/conselho/montagem/${id}`, clica `Observações da equipe Eq. de Canto`, preenche `Nova observação sobre esta equipe…` com `Canto precisa de mais vozes`, `Enviar observação`, vê `Observação registrada.`
  - Paróquia recarrega `/montagem/${id}`: card do Canto mostra `title` `1 observação do Conselho`; abre o card e vê o texto no drawer; o card geral mostra `Eq. de Canto` antes do texto.
  - Conselho abre o sheet, `Apagar` → `Sim`, vê `Observação apagada.`; paróquia recarrega e o texto sumiu.
  - Conselho clica na aba `Quadrantes` e vê `A paróquia ainda não anexou quadrantes a este encontro.`
  - O teste existente continua passando (painel geral com o mesmo placeholder e botão).

- [ ] **Step 2: Rodar** — (na raiz) `npm run test:e2e -- conselho` → PASS.

- [ ] **Step 3: Verificação completa** — server: `npm run lint && npx tsc --noEmit && npm test`; client: `npm run lint && npx tsc --noEmit && npx vitest run && npm run build` → tudo verde.

- [ ] **Step 4: Commit** — `git commit -m "test(e2e): observação por equipe e aba Quadrantes no Conselho"`
