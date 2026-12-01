# SGM Core

Sistema de gestão do Segue-me (Fichas + Montagem), diocese de Crato.

Stack: Next.js · NestJS · PostgreSQL · Docker

## Como rodar

```
docker-compose up
```

Sobe Postgres + server (`:3001`) + client (`:3000`). Rodar migrations/seed de dentro de `/server`:
`npx prisma migrate dev` e `npm run prisma:seed` (popula fichas + casais fake pra testar).

## Documentação

- `docs/requisitos.md` — o que o sistema faz (requisitos funcionais e não funcionais)
- `docs/regras-imutaveis.md` — regras de negócio do Segue-me (R1 a R9). **Ler sempre** antes de mexer em qualquer lógica do módulo Montagem — nenhuma dessas regras pode ser violada, mesmo sem pedido explícito.
- `docs/implantacao.md` — norma oficial do Segue-me sobre implantação (madrinha, afilhada, sementeira, montagem dos 3 primeiros encontros). Base do modelo de sementeira/pessoa de fora (#63).
- `docs/ux-e-fluxos.md` — fluxos de usuário e decisões de UX. Ler antes de criar ou alterar qualquer tela.
- `docs/design-system.md` — tokens visuais e mapa de componentes shadcn. Ler antes de estilizar algo novo.
- `docs/arquitetura.md` — decisões técnicas (backend, frontend, multi-tenancy, testes, CI/CD). **Ler sempre** antes de criar estrutura de pastas, escolher biblioteca nova ou decidir padrão de código.
- `docs/deploy.md` — como a produção está montada (Neon, S3, Render, Vercel), variáveis, migrations e checklist pós-deploy. Ler antes de mexer em deploy, env vars ou schema em produção.
- `docs/sucessao.md` — guia em português simples pra quem não é técnico (e se o site cair, contas e donos, o que não mexer).
- `docs/producao.md` — avaliação do que falta pra ser um produto de verdade; cada pendência aponta pra
  sua issue. **Status e backlog vivem no GitHub Project** (https://github.com/users/Lucassec1/projects/2,
  milestone "Saída da ED" em 15/12/2026) — templates de issue/PR em `.github/`.
- `.claude/agents/` — subagentes do Claude Code: `scrum` (backlog, issues e GitHub Project) e `qa`
  (revisão de diff orientada a risco e testes de regressão).
- `docs/historico/` — documentos datados que ficam só de registro (code review de 04/09, propostas de evolução); não são fonte de verdade.

## Estrutura do projeto

```
/server   — API NestJS
/client   — Next.js
/docs     — documentação de produto (acima)
```

`server/CLAUDE.md` e `client/CLAUDE.md` guardam as convenções específicas de cada lado (estrutura de módulos/pastas, como criar endpoint, como usar os componentes do design system etc.) — leia o que for relevante pra pasta em que estiver trabalhando.

## Estado atual

- **Módulo Fichas: pronto** — CRUD completo de Ficha do Jovem e Ficha do Casal (server +
  client), Sidebar de navegação, dashboard, página de detalhe com header (foto/nome/situação),
  histórico de equipes e dados cadastrais em seções empilhadas. Upload real de foto 3x4
  (JPEG/PNG/WEBP, até 5MB) — binário no S3 (bucket privado, ver
  `server/src/common/uploads/s3-storage.ts`), não filesystem (hospedagem com disco efêmero
  perderia o arquivo a cada restart/deploy). Upload em lote: botão "Fotos em lote"
  nas listas de Jovens e Casais — escolhe arquivos ou uma pasta, sugere a ficha pelo nome do arquivo
  (`client/lib/fotos-lote.ts`) e mostra uma tela de conferência antes de enviar; envia um por vez
  pelo endpoint individual, esperando quando bate no rate limit (429).
  Serviço em outra paróquia (30/11/2026): cadastrado à mão no histórico da Ficha do Jovem, conta
  pra R2/R3. Número do encontro e cor do círculo estão **opcionais provisoriamente** (paróquias
  validando os campos — `docs/superpowers/specs/2026-11-30-fichas-carga-basilica-design.md`).
  Carga de planilha: `npm run prisma:import-fichas` (`docs/deploy.md`, seção 6).
- **Módulo Montagem: quase completo** — schema, backend (montagens, alocações, equipes,
  lista de substituição, log de atividade, quadrantes) com regras R1–R6 e R9 aplicadas (R1–R4 não bloqueiam desde 14/10/2026: R1–R3 viram badge, R4 pede confirmação) e
  testadas (specs em `server/src/modules/montagem/*.spec.ts`); frontend com quadro das 16
  equipes, drawer por equipe, lista completa, aba Convites (status + log), aba Substituições
  (lista de substituição, pessoas que desistiram e nomes fora da montagem), página Quadrantes na
  barra lateral (upload/download de PDF por encontro), criar/editar/finalizar
  montagem, ícones das equipes (`EquipeIcon`).
  **Falta:** exportação na interface — os endpoints CSV (fichas, casais, montagem) existem no
  backend, mas o card de Exportação foi removido do dashboard em 17/09 e nenhuma tela leva a eles;
  o .xlsx completo também segue pendente (issue #58, `docs/producao.md` item 4). Quadrantes: binário no S3, mesmo
  padrão das fotos de Ficha.
- **Implantação: pronta** (13/11/2026, `docs/superpowers/specs/2026-11-13-implantacao-design.md`) —
  o Conselho cria e conduz o vínculo madrinha → afilhada (Sementeira → Implantação →
  Acompanhamento → Encerrada); a madrinha marca as fichas de sementeira (transferidas pra afilhada
  ao iniciar), atua como afilhada durante a implantação ("Atuar como" no menu da conta) e libera
  fichas pontuais no acompanhamento; os encontros 1–3 da afilhada nascem com as vagas dos Anexos
  I–III (`server/src/modules/implantacao/anexos.ts`). Exceções à R7 concentradas em
  `server/src/modules/montagem/pessoas-elegiveis.ts`. A opção antiga "Implantação" da montagem virou
  "Recebe sementeira" (coluna continua `ehImplantacao`).
- **Auth: pronto** — login JWT (cookie httpOnly) por conta de paróquia (compartilhada, não
  individual; login = e-mail da paróquia, cadastrado pelo Conselho; a senha é criada pela própria
  paróquia no primeiro acesso, por link enviado ao e-mail por SMTP — Gmail do sistema, `server/src/common/email/` — o mesmo link serve pra
  "esqueceu a senha"), guard global exigindo sessão em quase tudo, isolamento real entre paróquias
  (R7) e Conselho implementado de verdade (R8) — ver seção "Isolamento por paróquia" abaixo e
  `server/CLAUDE.md` pro padrão de guard/rota. `paroquiaId` não é mais aceito de nenhum
  endpoint vindo do client — sempre vem do token.
- **Produção**: Neon (Postgres), S3 (fotos/quadrantes), Render (server) e Vercel (client) — deploy feito em
  21/09/2026; validação em produção e documentos de operação em `docs/deploy.md` e `docs/sucessao.md`.
  **Deploy sai da branch `producao`, não da `main`** — publicar é um PR `main` → `producao`
  (`docs/deploy.md`, seção 4).
- **CI**: GitHub Actions rodando lint + typecheck + testes + build (server e client) em push/PR pra `main`.
  E2E (Playwright, `npm run test:e2e`) roda no CI também, depois que server e client passam — job
  `e2e`, com Postgres de service container. Cobre Cadastro de Ficha, Montagem e o ciclo
  Conselho → paróquia (observações, R7/R8) + atalhos do Dashboard.

## Isolamento por paróquia

**Decisão revertida em 15/09/2026** (a decisão anterior de adiar multi-paróquia/Conselho até o
protótipo validar foi substituída por uma decisão explícita do Lucas de implementar R7/R8 de
verdade agora — ver `docs/producao.md`, bloqueador #3). R7 (isolamento real entre paróquias) e
R8 (Conselho: leitura cross-paróquia da Montagem, observações, gestão de credenciais de
paróquia) estão implementados e testados no backend.

Exceção com prazo à R7: a **implantação** (madrinha atuando como afilhada; candidatos das duas
paróquias nos encontros de anexo; fichas liberadas no acompanhamento) — ver R7 em
`docs/regras-imutaveis.md`.

`paroquia_id` chega em toda query via `request.user.paroquiaId` (do JWT), nunca mais do client
— `ParoquiaScopeGuard`/`MontagemScopeGuard` fazem a garantia central. O client (login,
proteção de rota, área do Conselho) está sendo implementado/validado nesta mesma etapa.
