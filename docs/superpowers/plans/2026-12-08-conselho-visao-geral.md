# Conselho: Visão geral e navegação — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Área do Conselho com barra lateral, Visão geral do andamento de todas as paróquias, lista de
Paróquias limpa, página da paróquia com bloco Acesso, resumo + filtro na montagem e números romanos.

**Architecture:** Uma rota nova de leitura (`GET /conselho/visao-geral`) com a conta de vagas numa
função pura testada; `GET /paroquias` ganha `encontroEmAndamento`. No client, layout do Conselho com
`SidebarProvider`, telas reorganizadas e componentes pequenos em `client/components/conselho/`.

**Tech Stack:** NestJS + Prisma (Jest), Next.js + TanStack Query + shadcn (Vitest), Playwright.

**Spec:** `docs/superpowers/specs/2026-12-08-conselho-visao-geral-navegacao-design.md`

## Global Constraints

- Sem destaque/alerta automático; dias em texto neutro: `faltam N dias` / `falta 1 dia` / `é hoje` / `passou há N dias` / `passou há 1 dia`.
- R8: nenhum dado de ficha nas rotas novas (alocações só com `status`).
- Contagem igual ao quadro da paróquia: total = casais + rapazes + moças + jovens; aceitas = ACEITO; ocupadas = RASCUNHO+CONVIDADO+ACEITO; Círculos fechados = equipe `ehCirculos` com ≥1 alocação ativa e todas ACEITO.
- Romano só na área do Conselho: `${romano(n)} Encontro` (`client/lib/utils.ts`).
- Sem migration, sem env nova, sem date-fns (`Intl.RelativeTimeFormat('pt-BR')`).
- E2E: nenhum login novo (limite 10 logins/min na suíte).

## Review Focus

- Montagem em andamento sem nenhuma vaga/alocação (recém-criada): card mostra `0 de N aceitos`, Círculos em aberto, sem divisão por zero na barra. Teste na Task 1 (função) e Task 4 (card).
- Paróquia com mais de uma conta PAROQUIA ou sem conta: lista e bloco Acesso usam a primeira / mostram "Sem conta". Teste na Task 5.
- Encontro com data já passada mas ainda EM_ANDAMENTO: texto `passou há N dias`, sem quebrar a ordenação. Teste na Task 4 (helper de dias).
- Montagem do Conselho com todas as equipes fechadas e filtro marcado: mensagem `Todas as equipes estão fechadas.` Teste na Task 6.
- Log vazio: `Sem movimentação`. Teste na Task 4.

---

### Task 1: Função pura `resumirMontagem` + `GET /conselho/visao-geral` (server)

**Files:**

- Create: `server/src/modules/conselho/resumo-visao-geral.ts`, `server/src/modules/conselho/resumo-visao-geral.spec.ts`
- Modify: `server/src/modules/conselho/conselho.service.ts`, `server/src/modules/conselho/conselho-montagens.controller.ts` (ou controller novo `conselho-visao-geral.controller.ts` registrado no `ConselhoModule`, rota `conselho/visao-geral`, mesmos guards), `server/src/modules/conselho/conselho.service.spec.ts`

**Interfaces:**

- Produces:
  - `resumirMontagem(vagas: { quantidadeCasais: number; quantidadeRapazes: number; quantidadeMocas: number; quantidadeJovens: number; equipe: { ehCirculos: boolean }; alocacoes: { status: StatusConvite }[] }[]): { totalVagas: number; aceitas: number; ocupadas: number; circulosFechados: boolean }`
  - `ConselhoService.visaoGeral()` → `{ emAndamento: { id, numeroEncontro, data, paroquia:{id,nome}, totalVagas, aceitas, ocupadas, circulosFechados, ultimaMovimentacao: Date|null, observacoes: number }[]; semEncontro: {id,nome}[]; finalizadas: {id, numeroEncontro, data, paroquia:{id,nome}}[] }`
  - HTTP `GET /conselho/visao-geral` (CONSELHO only).

- [ ] **Step 1: Testes da função** — `soma casais e jovens de todas as vagas`; `aceitas conta só ACEITO`; `ocupadas conta RASCUNHO, CONVIDADO e ACEITO`; `RECUSADO, DESISTIU e SUBSTITUIDO não contam`; `sem vagas → tudo 0 e Círculos em aberto`; `Círculos sem alocação → em aberto`; `Círculos com um CONVIDADO → em aberto`; `Círculos todos ACEITO → fechados`.
- [ ] **Step 2: Testes do service** (mock prisma `montagem.findMany` chamado 2x — em andamento e finalizadas — e `paroquia.findMany`): `separa em andamento, sem encontro e finalizadas`; `em andamento ordenado por data asc` (assert `orderBy: { data: 'asc' }`); `ultimaMovimentacao null quando não há log`; `finalizadas com take 20 e data desc`; `select das alocações só traz status` (assert no include).
- [ ] **Step 3: Rodar e ver falhar** — `cd server && npx jest src/modules/conselho` → FAIL.
- [ ] **Step 4: Implementar.** Em andamento: `findMany({ where:{status:'EM_ANDAMENTO'}, orderBy:{data:'asc'}, include:{ paroquia:{select:{id,nome}}, vagas:{ select:{ quantidadeCasais, quantidadeRapazes, quantidadeMocas, quantidadeJovens, equipe:{select:{ehCirculos:true}}, alocacoes:{select:{status:true}} } }, logs:{ select:{createdAt:true}, orderBy:{createdAt:'desc'}, take:1 }, _count:{select:{observacoes:true}} } })`. `semEncontro` = paróquias cujo id não está nas em andamento (`paroquia.findMany({ orderBy:{nome:'asc'}, select:{id,nome} })`).
- [ ] **Step 5: Rodar e ver passar** — `cd server && npx jest src/modules/conselho && npx tsc --noEmit && npx eslint src/modules/conselho` → PASS.
- [ ] **Step 6: Commit** — `feat(server): visão geral do Conselho com o andamento de todas as paróquias`

---

### Task 2: `GET /paroquias` com `encontroEmAndamento` (server)

**Files:** Modify `server/src/modules/paroquias/paroquias.service.ts`; Test `server/src/modules/paroquias/paroquias.service.spec.ts`

**Interfaces:** Produces: cada item de `GET /paroquias` ganha `encontroEmAndamento: { id: string; numeroEncontro: number } | null`.

- [ ] **Step 1: Testes** — `encontroEmAndamento preenchido quando há montagem EM_ANDAMENTO`; `null quando não há`; `senhaHash continua fora da resposta` (já existe? manter/assert).
- [ ] **Step 2: Rodar e ver falhar** — `npx jest src/modules/paroquias` → FAIL.
- [ ] **Step 3: Implementar** — include `montagens: { where:{status:'EM_ANDAMENTO'}, select:{id,numeroEncontro}, take:1 }` e mapear para `encontroEmAndamento` (sem expor `montagens`).
- [ ] **Step 4: Rodar e ver passar** — `npx jest src/modules/paroquias && npx tsc --noEmit` → PASS.
- [ ] **Step 5: Commit** — `feat(server): lista de paróquias traz o encontro em andamento`

---

### Task 3: Layout com barra lateral, trilha e rotas (client)

**Files:**

- Create: `client/components/conselho/conselho-sidebar.tsx`, `client/components/conselho/conselho-sidebar.test.tsx`, `client/components/conselho/trilha.tsx`, `client/components/conselho/trilha.test.tsx`
- Modify: `client/app/(conselho)/layout.tsx`
- Create: `client/app/(conselho)/conselho/paroquias/page.tsx` (conteúdo atual de `conselho/page.tsx` movido; reescrita vem na Task 5)
- Modify: `client/app/(conselho)/conselho/page.tsx` (placeholder `PageHeader "Visão geral"` até a Task 4)

**Interfaces:**

- Produces: `<ConselhoSidebar />`; `<Trilha itens={{ rotulo: string; href?: string }[]} />` (último sem `href` → `aria-current="page"`; `nav aria-label="Caminho"`; separador `›` com `aria-hidden`).

- [ ] **Step 1: Testes** — sidebar: `mostra Visão geral, Paróquias e Implantações`; `marca ativo Paróquias em /conselho/paroquias/x` e `Visão geral só em /conselho exato` (mock `next/navigation` `usePathname`). Trilha: `links nos itens com href e aria-current no último`.
- [ ] **Step 2: Rodar e ver falhar** — `cd client && npx vitest run components/conselho/conselho-sidebar components/conselho/trilha` → FAIL.
- [ ] **Step 3: Implementar** — sidebar copiando a estrutura do `AppSidebar` (logo, `collapsible="icon"`, `ContaMenu` no footer); ícones `LayoutDashboard`, `Church`, `Sprout`. Layout com `SidebarProvider`/`SidebarInset`, header `SidebarTrigger` + "SGM Core · Conselho", mesma guarda de sessão.
- [ ] **Step 4: Rodar e ver passar** — `npx vitest run components/conselho && npx tsc --noEmit && npx eslint app components` → PASS.
- [ ] **Step 5: Commit** — `feat(client): Conselho com barra lateral, trilha e rota de Paróquias`

---

### Task 4: Tela Visão geral (client)

**Files:**

- Modify: `client/lib/api/conselho.ts`, `client/lib/hooks/use-conselho.ts`, `client/lib/types.ts` (ou tipo local em `api/conselho.ts`)
- Create: `client/lib/datas.ts` + `client/lib/datas.test.ts`
- Create: `client/components/conselho/card-encontro-andamento.tsx` + teste
- Modify: `client/app/(conselho)/conselho/page.tsx`
- Test: `client/app/(conselho)/conselho/page.test.tsx`

**Interfaces:**

- Consumes: HTTP da Task 1.
- Produces: `apiClient.conselhoVisaoGeral(): Promise<VisaoGeralConselho>`; `useConselhoVisaoGeral()`; `diasAteEncontro(data: string, hoje?: Date): string`; `ultimaMovimentacao(iso: string | null, agora?: Date): string` (`Sem movimentação` / `última movimentação hoje` / `última movimentação há N dias` / `há 1 dia`); `<CardEncontroAndamento encontro={VisaoGeralConselho['emAndamento'][number]} />`.

- [ ] **Step 1: Testes** — datas: os 5 textos de dias (faltam N, falta 1, é hoje, passou há 1, passou há N) com `hoje` fixo; `ultimaMovimentacao` null/hoje/1 dia/N dias. Card: `mostra paróquia, IV Encontro e data`; `barra e "123 de 179 aceitos"`; `"+20 convidados ou em rascunho" só quando ocupadas > aceitas`; `Círculos fechados/em aberto`; `observações só quando > 0`; `link Abrir montagem pra /conselho/montagem/{id}`; `0 de 0 sem quebrar`. Página: `vazio "Nenhuma paróquia está montando um encontro agora."`; `linha de paróquias sem encontro com links`; `finalizados dentro de details "Encontros finalizados (N)"`.
- [ ] **Step 2: Rodar e ver falhar** — `npx vitest run lib/datas components/conselho/card-encontro "app/(conselho)/conselho/page"` → FAIL.
- [ ] **Step 3: Implementar.**
- [ ] **Step 4: Rodar e ver passar** — `npx vitest run && npx tsc --noEmit` → PASS.
- [ ] **Step 5: Commit** — `feat(client): Visão geral do Conselho com o andamento dos encontros`

---

### Task 5: Lista de Paróquias e página da paróquia (client)

**Files:**

- Modify: `client/lib/api/conselho.ts` (`ParoquiaComConta` ganha `encontroEmAndamento`)
- Modify: `client/app/(conselho)/conselho/paroquias/page.tsx`, `client/app/(conselho)/conselho/paroquias/[id]/page.tsx`
- Create: `client/components/conselho/acesso-paroquia.tsx` (+ teste)
- Test: `client/app/(conselho)/conselho/paroquias/page.test.tsx`

**Interfaces:**

- Consumes: `encontroEmAndamento` (Task 2), `Trilha` (Task 3), `TrocarEmailParoquiaDialog`, `RedefinirAcessoButton` (existentes).
- Produces: `<AcessoParoquia paroquia={ParoquiaComConta} />`.

- [ ] **Step 1: Testes** — lista: `linha mostra "IV Encontro em andamento" ou "Sem encontro em andamento"`; `etiqueta Acesso ativo / Aguardando primeiro acesso / Sem conta`; `cada linha é role=group com aria-label do nome` (E2E depende); `sem botões de conta na lista`. Acesso: `mostra e-mail, situação e os dois botões`; `aviso de login antigo quando login sem @`; `Sem conta cadastrada.`; `aguardando primeiro acesso não mostra Redefinir acesso` (igual hoje).
- [ ] **Step 2: Rodar e ver falhar.**
- [ ] **Step 3: Implementar.** Página da paróquia: `useParoquias()` pra achar a paróquia pelo id (nome + conta) e `useConselhoMontagens({ paroquiaId })`; trilha _Paróquias › {nome}_; título = nome; seção Encontros (linhas, romano, data, `MontagemStatusBadge`, vazio `Esta paróquia ainda não tem encontros no sistema.`); card Acesso.
- [ ] **Step 4: Rodar e ver passar** — `npx vitest run && npx tsc --noEmit` → PASS.
- [ ] **Step 5: Commit** — `feat(client): lista de paróquias limpa e página da paróquia com acesso`

---

### Task 6: Montagem do Conselho — trilha, romano, resumo e filtro (client)

**Files:**

- Create: `client/components/conselho/resumo-montagem-conselho.tsx` (+ teste)
- Modify: `client/app/(conselho)/conselho/montagem/[id]/page.tsx`
- Test: `client/app/(conselho)/conselho/montagem/[id]/page.test.tsx` (filtro)

**Interfaces:**

- Consumes: `resumoEquipe` (`client/lib/montagem.ts`), `diasAteEncontro` (Task 4), `Trilha` (Task 3).
- Produces: `<ResumoMontagemConselho vagas={VagaComAlocacoes[]} data={string} />` — barra + `X de Y aceitos`, contagem por status (`Rascunho N · Convidado N · Aceito N · Recusou/desistiu N`), Círculos, dias.

- [ ] **Step 1: Testes** — resumo: `números batem com resumoEquipe`; `contagem por status`; `Círculos fechados/em aberto`. Página: `filtro "Só equipes com pendência" esconde equipes fechadas`; `com tudo fechado e filtro marcado mostra "Todas as equipes estão fechadas."`; `título "IV Encontro" e trilha Paróquias › {paróquia} › IV Encontro` (mock dos hooks de `use-conselho`).
- [ ] **Step 2: Rodar e ver falhar.**
- [ ] **Step 3: Implementar.**
- [ ] **Step 4: Rodar e ver passar** — `npx vitest run && npx tsc --noEmit && npx eslint app components lib` → PASS.
- [ ] **Step 5: Commit** — `feat(client): montagem do Conselho com resumo, filtro de pendências e romano`

---

### Task 7: E2E e verificação final

**Files:** Modify `e2e/conselho.spec.ts`

- [ ] **Step 1: Ajustar** (sem login novo):
  - 1º teste: depois do login do Conselho, ele está em `/conselho`; ver o card com `Paróquia E2E 2` (nome da paroquia2 no seed-e2e) em "Em andamento"; clicar `Abrir montagem` em vez de `goto` direto; ao final, trilha leva de volta à paróquia (`getByRole('navigation', { name: 'Caminho' }).getByRole('link', { name: <nome> })`).
  - Teste de cadastro: após login, `goto('/conselho/paroquias')`; o `group` da paróquia mostra `Aguardando primeiro acesso`; o e-mail é conferido na página da paróquia (bloco Acesso).
  - Asserts com `1º Encontro` na área do Conselho viram `I Encontro`.
- [ ] **Step 2: Rodar** — `npx playwright test --reporter=line` → todos passam.
- [ ] **Step 3: Verificação completa** — server `npm run lint && npx tsc --noEmit && npm test`; client `npm run lint && npx tsc --noEmit && npx vitest run && npm run build` → verde.
- [ ] **Step 4: Commit** — `test(e2e): Visão geral e navegação do Conselho`
