# Conselho: montagem organizada, observações por equipe e aba Quadrantes — design

Data: 07/12/2026 · Branch: `feat/conselho-observacoes-equipe`

## Objetivo

Melhorar a tela do Conselho que mostra uma montagem específica
(`client/app/(conselho)/conselho/montagem/[id]/page.tsx`). Três problemas:

1. **Os nomes ficam todos juntos.** Hoje cada cargo mostra as pessoas como etiquetas, uma do lado da
   outra, e fica difícil ler.
2. **Só existe observação da montagem inteira.** Fica num painel no fim da página. O Conselho quer
   também anotar diretamente numa equipe.
3. **O Conselho não vê os quadrantes.** As rotas de quadrantes são bloqueadas para ele pelo
   `MontagemScopeGuard`.

## Decisões do Lucas (brainstorming de 04–07/12/2026)

1. **A paróquia vê a observação de equipe em dois lugares.** No quadro, o card da equipe ganha um
   ícone de anotação com a contagem e as observações aparecem dentro do drawer da equipe. O card de
   observações acima das abas também lista tudo, com o nome da equipe na frente.
2. **Quem escreveu pode apagar a própria observação.** Ninguém mais apaga e ninguém edita. A paróquia
   não responde nem marca como resolvida.
3. **Layout "uma pessoa por linha".** Cada cargo vira um subtítulo com as pessoas embaixo, uma por
   linha e o status à direita. O cabeçalho da equipe mostra o preenchimento (ex.: 9/10) e o botão de
   anotação. As equipes continuam em 2 colunas.
4. **Aba Quadrantes no Conselho só para baixar.** R8: o Conselho só lê. Enviar e apagar PDF continuam
   só com a paróquia.

## Fora do escopo

- Editar observação; a paróquia responder ou marcar como resolvida.
- O Conselho enviar ou apagar quadrantes.
- Mudar a lista de montagens do Conselho ou a página da paróquia no Conselho.

## Parte 1: Backend

### Schema

`ObservacaoMontagem` ganha a equipe, opcional:

```prisma
equipeId String?
equipe   Equipe? @relation(fields: [equipeId], references: [id])
@@index([equipeId])
```

Também precisa de `observacoes ObservacaoMontagem[]` em `Equipe`. `equipeId` vazio quer dizer
observação da montagem inteira, e é assim que as observações que já existem continuam. A migration
só adiciona a coluna nullable e o índice: não perde dado e não precisa de backfill. Em produção roda
antes do server novo (`docs/deploy.md`, seção 4).

### Rotas do Conselho (`conselho/montagens`, `RolesGuard` + `@Roles(CONSELHO)`)

| Rota                                       | Mudança                                                                                                                                                                         |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET :id/observacoes`                      | Passa a incluir `equipe { id, nome, slug }` e `minha: boolean` (`usuarioId === req.user.id`). Assim o client sabe onde mostrar o botão de apagar sem precisar do id do usuário. |
| `POST :id/observacoes`                     | `CreateObservacaoDto` ganha `equipeId?: string` (`@IsOptional() @IsUUID()`). Equipe inexistente → `BadRequestException('Equipe não encontrada')`.                               |
| `DELETE :id/observacoes/:observacaoId`     | Nova. Apaga se a observação é dessa montagem **e** de quem está logado. Senão → `NotFoundException`, sem revelar que ela existe. Responde 204.                                  |
| `GET :id/quadrantes`                       | Nova. Reaproveita `QuadrantesService.listar(montagemId)` depois de conferir que a montagem existe (`obterMontagem`).                                                            |
| `GET :id/quadrantes/:quadranteId/download` | Nova. Reaproveita `QuadrantesService.paraDownload`, com os mesmos headers do controller da paróquia.                                                                            |

- `QuadrantesService` passa a ser exportado pelo `MontagemModule` e importado no `ConselhoModule`.
  As rotas de quadrantes da paróquia não mudam.
- **Log (R9):** criar e apagar observação registra no `LogAtividade` da montagem
  (`CRIOU_OBSERVACAO` / `APAGOU_OBSERVACAO`, usuário = nome da conta de Conselho, detalhes = nome da
  equipe ou "Montagem"). Hoje criar observação não gera log. Passa a gerar, porque R9 pede log de
  toda alteração na montagem.
- **Lado da paróquia:** `GET /montagens/:id/observacoes` (`ResumoMontagemService.listarObservacoes`)
  passa a selecionar também `equipe { id, nome, slug }`. Continua só leitura.

### Testes (server)

`conselho.service.spec.ts`:

- cria observação geral (sem equipe) e de equipe;
- equipe inexistente → 400;
- lista com `minha` certo para o autor e para outra conta;
- apaga a própria;
- tentar apagar a de outra conta → 404, e a observação continua lá;
- tentar apagar com montagem errada → 404;
- quadrantes: lista e download de uma montagem existente; montagem inexistente → 404.

## Parte 2: Telas

### Conselho — montagem específica

Abas no topo (`Tabs` do shadcn, como no quadro da paróquia): **Encontro** e **Quadrantes**.

**Aba Encontro**

- Grid de equipes em 2 colunas, como hoje. Cada `BlocoEquipe` passa a ser:
  - **Cabeçalho:** ícone + nome da equipe, preenchimento `ocupadas/total` à direita e o botão de
    anotação (ícone `StickyNote`, com a contagem quando houver; `aria-label` "Observações da equipe
    X").
  - **Corpo:** para cada cargo, na ordem do catálogo, um subtítulo em caixa alta pequena e embaixo
    uma pessoa por linha: nome (`nomeAlocacao`) à esquerda e `AlocacaoStatusBadge` à direita, o
    mesmo componente do quadro da paróquia.
  - Recusado, desistiu e substituído ficam no fim do cargo, esmaecidos, e não contam no
    preenchimento. Vaga livre aparece como "N vagas a confirmar".
  - Ocupadas = alocações ativas (rascunho, convidado, aceito). Total = soma de casais + rapazes +
    moças + jovens das vagas da equipe (`jovensDaVaga` + casais).
- **Botão de anotação:** abre um `Sheet` lateral com o nome da equipe, as observações dela (mais
  recente primeiro, nome de quem escreveu e data) e um campo "Nova observação sobre esta equipe" com
  o botão Enviar. Nas observações com `minha = true` aparece "Apagar", com confirmação inline
  ("Apagar esta observação?" Sim / Cancelar). Não usa `window.confirm`.
- **Observações da montagem**, no fim da página: o painel atual, filtrado para `equipe == null`,
  com o mesmo "Apagar" nas próprias. Quando houver observações de equipe, uma linha leva até elas:
  "Também há N observações em equipes".
- Componentes novos em `client/components/conselho/`: `bloco-equipe-conselho.tsx`,
  `observacoes-equipe-sheet.tsx` e `observacao-item.tsx`. O item é compartilhado entre o sheet e o
  painel geral (texto, autor, data, apagar). A página fica só com as abas e a composição.

**Aba Quadrantes**

- Lista os PDFs da montagem: nome, tamanho, data e botão Baixar. Mesmo visual da
  `QuadrantesSection` da paróquia, sem enviar nem apagar. Vazio: "A paróquia ainda não anexou
  quadrantes a este encontro."
- O download usa a rota nova do Conselho, com o mesmo padrão de download autenticado (cookie) da
  `QuadrantesSection`.

### Paróquia — quadro da montagem

- **`EquipeCard`:** quando a equipe tem observações, mostra um ícone de anotação com a contagem
  (só leitura, `title` "N observações do Conselho").
- **`EquipeDrawer`:** no topo, uma seção "Observações do Conselho" com as observações daquela
  equipe (texto, autor, data), quando houver.
- **`ObservacoesConselhoCard`** (acima das abas): continua listando tudo. A observação de equipe
  ganha uma etiqueta com o ícone e o nome da equipe antes do texto.
- Os três leem o mesmo `useObservacoesConselho(montagemId)`. O agrupamento por equipe acontece no
  client, sem rota nova.

### Hooks e api-client

- `use-conselho.ts`:
  - `useCriarObservacao` passa a receber `{ texto, equipeId? }`;
  - novo `useApagarObservacao(montagemId)`, que invalida a lista;
  - novo `useConselhoQuadrantes(montagemId)`.
- `api-client`: `conselhoApagarObservacao`, `conselhoListQuadrantes` e a URL de download do
  Conselho.
- `types.ts`: `ObservacaoConselho` ganha `equipe?: { id; nome; slug } | null` e `minha?: boolean`.

### Testes (client e E2E)

- Vitest:
  - `bloco-equipe-conselho`: uma pessoa por linha, inativos esmaecidos no fim, preenchimento certo;
  - `observacoes-equipe-sheet`: envia com `equipeId`, apagar só nas `minha`, confirmação;
  - `observacoes-conselho-card`: etiqueta da equipe.
- E2E (`e2e/`, ciclo Conselho → paróquia que já existe): o Conselho anota numa equipe; a paróquia
  vê o ícone no card e a observação no drawer; o Conselho apaga e ela some. O Conselho abre a aba
  Quadrantes e vê o estado vazio.

## Regras

- **R8:** o Conselho continua só lendo a montagem, sem ver fichas. A observação mostra o nome de
  quem está logado, nunca um campo digitável. Quadrantes só para baixar.
- **R7:** as rotas novas de Conselho não aceitam `paroquiaId`. As da paróquia continuam filtrando
  pelo token.
- **R9:** criar e apagar observação entram no log da montagem.

## Deploy

Migration aditiva (coluna nullable + índice). Publicar com o PR `main` → `producao` de sempre. A
migration roda no Neon antes ou junto com o server novo, sem variável de ambiente nova.
