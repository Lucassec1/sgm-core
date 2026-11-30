# Serviço em outra paróquia, campos opcionais e carga da Basílica — plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ficha do Jovem aceita número do encontro/cor do círculo vazios, ganha "serviço em outra
paróquia" (que conta pra R2/R3) e há um script pra importar a planilha da Basílica em produção.

**Architecture:** Migration Prisma (2 colunas nullable + tabela `ServicoExterno`). Rotas novas no
`FichasController`. A contagem de R2/R3 em `alocacoes.service.ts` e `sugestoes-montagem.service.ts`
soma os serviços externos. No client: hooks/API novos + Dialog no Histórico. Script de importação
com o parse numa lib pura testada pelo Jest do server.

**Tech Stack:** NestJS + Prisma 7 + Jest (server), Next.js + react-query + zod + shadcn + Vitest (client).

**Spec:** `docs/superpowers/specs/2026-11-30-fichas-carga-basilica-design.md`

## Global Constraints

- Sexo e data de nascimento **continuam obrigatórios**; só `numeroEncontro` e `corCirculo` ficam opcionais.
- `paroquiaId` sempre do token (`@ParoquiaAtual()`), nunca do client. Ficha de outra paróquia → 404 (`findOne(id, paroquiaId)`).
- R1–R4 só avisam, nunca bloqueiam (`docs/regras-imutaveis.md`, topo).
- Vazio na tela = "—". Item do filtro: "Sem encontro". Botão: "Adicionar serviço em outra paróquia".
- Sem `window.confirm`/alert (remoção com confirmação inline).
- Commits sem trailer Co-Authored-By (preferência do Lucas).
- Desvio do spec: a lib do parser fica em `server/src/common/import/fichas-csv.ts` (o Jest do server
  tem `rootDir: src`), e o script `server/prisma/import-fichas-csv.ts` importa dela.

## Review Focus

- Ficha sem `numeroEncontro` na montagem I: `encontroAnterior = 0` e o efetivo 0 casam. Ela vai pra
  prioridade 1, o que está certo (anterior ao I). Teste na Task 2.
- `listNumerosEncontro` com fichas nulas não pode devolver `null` no array (o select do client quebra). Teste na Task 1.
- Remover serviço externo de uma ficha de outra paróquia, ou com um `servicoId` de outra ficha → 404. Teste na Task 3.
- Linha da planilha com serviço em branco não cria `ServicoExterno`. Equipe desconhecida aborta antes de gravar. Teste na Task 7.
- Exportação CSV com encontro/cor nulos sai em branco, não "null". Teste na Task 1.

---

### Task 1: Schema, migration e campos opcionais no server

**Files:**

- Modify: `server/prisma/schema.prisma` (Ficha: `numeroEncontro Int?`, `corCirculo CorCirculo?`, relação `servicosExternos ServicoExterno[]`; Equipe: `servicosExternos ServicoExterno[]`; model `ServicoExterno` exatamente como no spec)
- Create: `server/prisma/migrations/<timestamp>_servico_externo_campos_opcionais/migration.sql` (via `npx prisma migrate dev --name servico_externo_campos_opcionais --create-only`)
- Modify: `server/src/modules/fichas/dto/create-ficha.dto.ts` (`numeroEncontro` e `corCirculo` com `@ValidateIf((_, v) => v !== null && v !== undefined)`, tipo `number | null` / `CorCirculo | null`, opcionais)
- Modify: `server/src/modules/fichas/dto/query-fichas.dto.ts` (`semEncontro?: boolean` com `@Transform(({ value }) => value === 'true' || value === true)` + `@IsBoolean()`)
- Modify: `server/src/modules/fichas/fichas.service.ts` (`findAll`: `semEncontro` → `numeroEncontro: null`; `listNumerosEncontro`: `where: { paroquiaId, numeroEncontro: { not: null } }`, retorno `number[]`; `exportCsv`: `?? ''` em encontro/cor)
- Test: `server/src/modules/fichas/fichas.service.spec.ts`

**Interfaces:**

- Produces: `Ficha.numeroEncontro: number | null`, `Ficha.corCirculo: CorCirculo | null`; model `ServicoExterno { id, fichaId, paroquiaNome, numeroEncontro, equipeId, coordenou, createdAt }`; query `GET /fichas?semEncontro=true`.

- [ ] **Step 1: Testes que falham** em `fichas.service.spec.ts`:
  - `findAll` com `{ semEncontro: true }` → `prisma.ficha.findMany` chamado com `where` contendo `numeroEncontro: null`.
  - `listNumerosEncontro` → `findMany` chamado com `where: { paroquiaId, numeroEncontro: { not: null } }`.
  - `create` com `numeroEncontro: undefined, corCirculo: undefined` → grava sem os campos (sem lançar).
  - `exportCsv` com ficha `numeroEncontro: null, corCirculo: null` → a linha não contém `null`.
- [ ] **Step 2:** `cd server && npx jest src/modules/fichas` → FAIL.
- [ ] **Step 3:** Schema + `npx prisma migrate dev --name servico_externo_campos_opcionais` (gera SQL com `DROP NOT NULL` e `CREATE TABLE "ServicoExterno"`, FK com `ON DELETE CASCADE` pra ficha) + DTOs + service.
- [ ] **Step 4:** `npx jest src/modules/fichas && npx tsc --noEmit` → PASS (se o `tsc` acusar outros pontos que leem `numeroEncontro`/`corCirculo` como não-nulos, tratar com `?? 0`/`?? ''` onde só formatam).
- [ ] **Step 5:** Commit `feat(server): número do encontro e cor do círculo opcionais na ficha + tabela ServicoExterno`.

### Task 2: R5 com número do encontro vazio

**Files:**

- Modify: `server/src/modules/montagem/sugestoes-montagem.service.ts:173-175` (`encontroDe` devolve `0` quando `f.numeroEncontro === null`; atualizar o comentário: "sem número (vivenciou fora/não informado) também conta como anterior ao I")
- Test: `server/src/modules/montagem/sugestoes-montagem.service.spec.ts`

- [ ] **Step 1: Testes que falham:**
  - `candidatosJovens` na montagem nº 6: ficha A `numeroEncontro: 5`, B `numeroEncontro: null`, C `numeroEncontro: 3` → ordem `[A, C, B]`.
  - Montagem nº 1: B (`null`) e D (sementeira da própria paróquia) → os dois na prioridade de anterior (efetivo 0 = `encontroAnterior`), nenhum erro.
- [ ] **Step 2:** `npx jest sugestoes-montagem` → FAIL (ou erro de tipo).
- [ ] **Step 3:** Implementar.
- [ ] **Step 4:** `npx jest sugestoes-montagem` → PASS.
- [ ] **Step 5:** Commit `fix(server): R5 trata ficha sem número do encontro como anterior ao I`.

### Task 3: Endpoints de serviço externo

**Files:**

- Create: `server/src/modules/fichas/dto/create-servico-externo.dto.ts` (`paroquiaNome` `@IsString() @IsNotEmpty()`, `numeroEncontro` `@IsInt() @Min(1)`, `equipeId` `@IsUUID()`, `coordenou?` `@IsOptional() @IsBoolean()`)
- Modify: `server/src/modules/fichas/fichas.service.ts` — `listarServicosExternos(fichaId, paroquiaId)`, `criarServicoExterno(fichaId, dto, paroquiaId)` (400 se a equipe não existir), `removerServicoExterno(fichaId, servicoId, paroquiaId)` (404 se o serviço não for da ficha). Todos chamam `findOne(fichaId, paroquiaId)` antes. A lista inclui `equipe: { select: { id, nome, slug } }`, ordenada por `numeroEncontro desc`.
- Modify: `server/src/modules/fichas/fichas.controller.ts` — `GET/POST /fichas/:id/servicos-externos`, `DELETE /fichas/:id/servicos-externos/:servicoId`
- Test: `server/src/modules/fichas/fichas.service.spec.ts` (adicionar `servicoExterno` e `equipe` no mock)

**Interfaces:**

- Produces (JSON): `ServicoExterno & { equipe: { id: string; nome: string; slug: string } }`.

- [ ] **Step 1: Testes que falham:**
  - `criarServicoExterno` com ficha de outra paróquia → `NotFoundException` e `servicoExterno.create` não chamado.
  - `criarServicoExterno` com `equipeId` inexistente → `BadRequestException`.
  - `criarServicoExterno` ok → `create` com `{ fichaId, paroquiaNome: 'PSCJ', numeroEncontro: 17, equipeId, coordenou: false }`.
  - `removerServicoExterno` com serviço de outra ficha → `NotFoundException`, `delete` não chamado.
- [ ] **Step 2:** `npx jest src/modules/fichas` → FAIL.
- [ ] **Step 3:** Implementar DTO, service e controller.
- [ ] **Step 4:** `npx jest src/modules/fichas` → PASS.
- [ ] **Step 5:** Commit `feat(server): CRUD de serviço em outra paróquia na ficha do jovem`.

### Task 4: R2/R3 contam serviço externo

**Files:**

- Modify: `server/src/modules/montagem/alocacoes.service.ts` (`avisosDasAlocacoes`: buscar também `servicoExterno.findMany({ where: { fichaId: { in: fichaIds } }, select: { fichaId, equipeId } })` e somar no mapa `vezes` com a chave `f:<fichaId>`; o Grupo B via Comando Geral sai automaticamente do mesmo mapa)
- Modify: `server/src/modules/montagem/sugestoes-montagem.service.ts`:
  - `coordenadoresSugeridos`: Grupo A de fichas = `alocacoes: serviuNaEquipe` **OU** `servicosExternos: { some: { equipeId } }`; Comando Geral de fichas = idem com `comandoGeral.id`.
  - `vezesNaEquipe(equipeId, montagemId, 'fichaId')`: somar `servicoExterno.findMany({ where: { equipeId }, select: { fichaId } })`. Casais não mudam.
- Test: `alocacoes.service.spec.ts`, `sugestoes-montagem.service.spec.ts` (adicionar `servicoExterno: { findMany }` no mock, padrão `[]`)

- [ ] **Step 1: Testes que falham:**
  - avisos: jovem alocado em Animação com 1 `ServicoExterno` em Animação e nenhuma alocação anterior → aviso R2 `rotulo: '2ª vez nesta equipe'`.
  - avisos: jovem coordenando Animação com `ServicoExterno` em Animação → sem aviso R3.
  - avisos: jovem coordenando Animação com `ServicoExterno` no Comando Geral → sem aviso R3 (Grupo B).
  - sugestões: `coordenadoresSugeridos` → o `where` do findMany do Grupo A tem `OR` com `servicosExternos: { some: { equipeId } }`; a ficha retorna em `a`.
  - `candidatosJovens` com vaga em Animação + 2 serviços externos da ficha → `vezesNaEquipe: 2`.
- [ ] **Step 2:** `npx jest src/modules/montagem` → FAIL.
- [ ] **Step 3:** Implementar.
- [ ] **Step 4:** `npx jest` (server inteiro) → PASS.
- [ ] **Step 5:** Commit `feat(server): serviço em outra paróquia conta pra R2 e R3`.

### Task 5: Client — campos opcionais

**Files:**

- Modify: `client/lib/types.ts` (Ficha: `numeroEncontro: number | null`, `corCirculo: CorCirculo | null`; os outros `numeroEncontro` de linhas 140/208/222 só se forem de ficha)
- Modify: `client/components/fichas/ficha-form/ficha-schema.ts` (os dois `.optional()`/aceitando vazio; payload manda `null` quando vazio)
- Modify: `client/components/fichas/ficha-form/identificacao-section.tsx` (sem asterisco de obrigatório; select da cor com "Não informado")
- Modify: `client/components/fichas/fichas-filtros.tsx` + `client/lib/api/fichas.ts` (item "Sem encontro" → `semEncontro: true`)
- Modify: pontos que formatam encontro/cor (rodar `npm run typecheck`/`tsc` pra listar: `fichas/page.tsx`, `fichas/[id]/page.tsx`, `pessoa-preview-popover.tsx`, `circulo-badge.tsx`, `command-palette.tsx`…) → "—" quando nulo
- Test: `client/components/fichas/ficha-form.test.tsx`, `client/components/montagem/pessoa-preview-popover.test.tsx`

- [ ] **Step 1: Testes que falham:**
  - `ficha-form`: preencher só os obrigatórios (sem encontro/cor) e salvar → `onSubmit` chamado com `numeroEncontro: null, corCirculo: null`.
  - `pessoa-preview-popover`: ficha com `numeroEncontro: null` mostra "—".
- [ ] **Step 2:** `cd client && npx vitest run components/fichas/ficha-form.test.tsx components/montagem/pessoa-preview-popover.test.tsx` → FAIL.
- [ ] **Step 3:** Implementar e ajustar até `npx tsc --noEmit` passar.
- [ ] **Step 4:** `npm test && npx tsc --noEmit && npm run lint` → PASS.
- [ ] **Step 5:** Commit `feat(client): número do encontro e cor do círculo opcionais na ficha`.

### Task 6: Client — serviço em outra paróquia no Histórico

**Files:**

- Modify: `client/lib/types.ts` (`ServicoExternoItem` = JSON da Task 3)
- Modify: `client/lib/api/fichas.ts` (`listarServicosExternos(fichaId)`, `criarServicoExterno(fichaId, body)`, `removerServicoExterno(fichaId, servicoId)`)
- Modify: `client/lib/hooks/use-fichas.ts` (`useServicosExternos(fichaId)`, `useCriarServicoExterno(fichaId)`, `useRemoverServicoExterno(fichaId)`; as mutations invalidam a query da lista)
- Create: `client/components/fichas/servico-externo-dialog.tsx` (Dialog shadcn; campos Paróquia, Nº do encontro, Equipe — select das equipes via o hook de equipes já usado na montagem —, Coordenou (Switch); zod: paróquia obrigatória, encontro inteiro ≥ 1, equipe obrigatória)
- Modify: `client/components/fichas/historico-equipes-section.tsx` (`HistoricoEquipesSection` passa a renderizar a lista de serviços externos abaixo/junto: ícone da equipe, nome, meta `["Coordenação"?, "17º Encontro", "PSCJ"]`, botão remover com confirmação inline "Remover? Sim / Não"; botão "Adicionar serviço em outra paróquia" abre o Dialog. Só na seção do jovem, não no casal)
- Test: `client/components/fichas/historico-equipes-section.test.tsx`, `client/components/fichas/servico-externo-dialog.test.tsx`

- [ ] **Step 1: Testes que falham:**
  - seção: com 1 serviço externo `{ paroquiaNome: 'PSCJ', numeroEncontro: 17, equipe: { nome: 'Equipe da Animação' } }` mostra "Equipe da Animação", "17º Encontro" e "PSCJ".
  - seção: clicar remover → "Sim" chama `removerServicoExterno(fichaId, servicoId)`.
  - dialog: enviar sem paróquia mostra erro e não chama a API; enviar completo chama `criarServicoExterno` com `{ paroquiaNome: 'PSCJ', numeroEncontro: 17, equipeId, coordenou: false }`.
- [ ] **Step 2:** `npx vitest run components/fichas` → FAIL.
- [ ] **Step 3:** Implementar.
- [ ] **Step 4:** `npm test && npx tsc --noEmit && npm run lint` → PASS.
- [ ] **Step 5:** Commit `feat(client): cadastrar serviço em outra paróquia no histórico da ficha`.

### Task 7: Script de importação da planilha

**Files:**

- Create: `server/src/common/import/fichas-csv.ts` — funções puras:
  - `parseCsv(texto: string): Record<string, string>[]` (cabeçalho na 1ª linha, aspas duplas com vírgula dentro)
  - `parseEndereco(s: string): { logradouro: string; numero?: string; bairro?: string; cidade?: string; estado?: string; casou: boolean }` — padrão `"<logradouro>, <numero> – <bairro>, <cidade> - <UF>"` (travessão `–` ou hífen); sem casar → `{ logradouro: s, casou: false }`
  - `parseNascimento(ddmm: string, ano: number): Date` (UTC, meio-dia evita fuso)
  - `normalizar(s: string): string` (sem acento, minúsculo, sem prefixo "equipe d[aoe]s? ")
  - `casarEquipe(nome: string, equipes: { id: string; nome: string }[]): string | undefined`
  - `montarFicha(linha, opcoes: { sexo: 'RAPAZ'|'MOCA'; anoProvisorio: number; dataImportacao: string; paroquiaServico: string })` → dados de `Ficha` (sem `paroquiaId`) com `observacoes` = `"Sementeira — vivenciou na PSCJ. Ano de nascimento provisório (importação 30/11/2026)."` / `"Transferência. Ano de …"`
- Create: `server/src/common/import/fichas-csv.spec.ts`
- Create: `server/prisma/import-fichas-csv.ts` — args `--arquivo --login-paroquia --sexos M,F,... --ano-provisorio --paroquia-servico --encontro-servico [--gravar]`; acha a paróquia pelo `Usuario.login`; valida `sexos.length === linhas.length` e todas as equipes antes de gravar; imprime prévia (tabela nome/sexo/nascimento/endereço/serviço + avisos de endereço que não casou); com `--gravar`, `$transaction`: pula nome já existente na paróquia, cria ficha + `ServicoExterno`; no fim lista as fichas com ano provisório.
- Modify: `server/package.json` (`"prisma:import-fichas": "ts-node prisma/import-fichas-csv.ts"`)

- [ ] **Step 1: Testes que falham** (`fichas-csv.spec.ts`), com linhas reais da planilha:
  - `parseEndereco('Rua das Flores, 100 – Centro, Juazeiro do Norte - CE')` → `{ logradouro: 'Rua das Flores', numero: '100', bairro: 'Centro', cidade: 'Juazeiro do Norte', estado: 'CE', casou: true }`.
  - `parseEndereco('Sítio Tal')` → `{ logradouro: 'Sítio Tal', casou: false }`.
  - `parseCsv` de cabeçalho + 1 linha com endereço entre aspas → 7 campos, `endereco` inteiro.
  - `parseNascimento('16/02', 2000)` → `2000-02-16`.
  - `casarEquipe('Animação', [{ id: 'e1', nome: 'Equipe da Animação' }])` → `'e1'`; `'Faxina'` casa com `'Equipe da Faxina'`; `'Xyz'` → `undefined`.
  - `montarFicha` com `tipo: 'Transferência'` → observações começam com "Transferência"; sem `numeroEncontro`/`corCirculo`.
- [ ] **Step 2:** `cd server && npx jest src/common/import` → FAIL.
- [ ] **Step 3:** Implementar a lib + script + npm script.
- [ ] **Step 4:** `npx jest src/common/import` → PASS; rodar a prévia contra o banco local (docker) com o CSV real: `npm run prisma:import-fichas -- --arquivo ~/Downloads/cadastro-sgm-core-simples.csv --login-paroquia <login local> --sexos M,F,F,F,M,M,F,M,F,M --ano-provisorio 2000 --paroquia-servico PSCJ --encontro-servico 17` → 10 linhas, 7 serviços, 0 avisos de equipe.
- [ ] **Step 5:** Commit `feat(server): script de importação de fichas a partir de CSV`.

### Task 8: Docs e verificação final

**Files:**

- Modify: `CLAUDE.md` (Estado atual → Fichas: serviço em outra paróquia; encontro/cor opcionais provisoriamente) e `docs/requisitos.md` (2.1: serviço em outra paróquia; nota de campos opcionais em validação); `docs/deploy.md` (seção curta "Importar fichas de planilha" com o comando e o aviso de rodar sem `--gravar` antes)

- [ ] **Step 1:** Atualizar docs.
- [ ] **Step 2:** `cd server && npm run lint && npx tsc --noEmit && npm test && npm run build`; `cd client && npm run lint && npx tsc --noEmit && npm test && npm run build` → tudo verde.
- [ ] **Step 3:** Commit `docs: serviço em outra paróquia e importação de fichas`, push, PR pra `main` e merge com CI verde.
