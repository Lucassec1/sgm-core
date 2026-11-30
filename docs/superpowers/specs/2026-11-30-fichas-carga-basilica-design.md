# Serviço em outra paróquia, campos opcionais e carga da Basílica — design

Data: 30/11/2026 · Branch: `feat/servico-externo-carga-basilica`

## Objetivo

Dar acesso à **Basílica Santuário Nossa Senhora das Dores** (login `seguepnsdd@gmail.com`) e carregar
os 10 jovens da planilha `cadastro-sgm-core-simples.csv` (7 de sementeira, 3 transferências). A
Basílica já foi afilhada da PSCJ e hoje caminha sozinha (próximo encontro: VII, em 2027). Por isso os
10 entram como fichas normais da Basílica, sem o fluxo de implantação. O serviço que fizeram no XVII
encontro da PSCJ é registrado como **serviço em outra paróquia**. As próximas implantações seguem o
fluxo do Conselho que já existe.

## Decisões do Lucas (brainstorming de 30/11/2026)

1. A planilha não tem número do encontro nem cor do círculo. Esses dois campos ficam **opcionais
   por enquanto**. O pessoal vai validar se a ficha fica completa ou só com os dados da planilha +
   sexo. Se ficar completa, os campos voltam a ser obrigatórios (antes disso os dados faltantes são
   preenchidos). Se não, sai um fix removendo os campos. Por isso a mudança é mínima e reversível,
   sem tela nova de "ficha incompleta".
2. **Sexo continua obrigatório** (está nas duas opções em avaliação). O Lucas informou o sexo dos 10.
3. **Nascimento continua obrigatório**. A planilha só tem dia/mês. A carga usa o **ano 2000** como
   provisório, o Lucas corrige depois, e o script lista as fichas com ano provisório.
4. O serviço em outra paróquia ganha **tela própria**, porque transferências vão continuar chegando.

## Parte 1: número do encontro e cor do círculo opcionais

- **Schema:** `Ficha.numeroEncontro Int?` e `Ficha.corCirculo CorCirculo?`. A migration só remove o
  `NOT NULL`, sem risco para dados existentes.
- **Server:** `CreateFichaDto` com `@IsOptional()` nos dois campos e aceitando `null` no update
  (padrão `ValidateIf` já usado em `sementeiraDeId`). `listarEncontros` (filtro) ignora `null`. O
  filtro ganha `semEncontro=true` (fichas com `numeroEncontro: null`).
- **R5 (`sugestoes-montagem.service.ts`):** `numeroEncontro` nulo conta como **anterior ao I
  encontro** (efetivo 0), igual à sementeira. Não é o "imediatamente anterior" quando a montagem é a
  I. Mesmo tratamento, sem regra nova.
- **Client:** o schema zod (`ficha-schema.ts`) e a seção de identificação deixam os dois campos
  opcionais (com opção "Não informado" no select da cor). Lista, detalhe, prévia da pessoa e
  popovers mostram "—" quando vazio. `fichas-filtros` ganha o item "Sem encontro". Os tipos em
  `client/lib/types.ts` ficam `number | null` / `CorCirculo | null`. Os pontos que formatam
  "Nº encontro · cor" tratam o nulo.

## Parte 2: serviço em outra paróquia

### Modelo

```prisma
// Serviço numa equipe de encontro de outra paróquia, fora do sistema (ex.: jovem transferido, ou
// sementeira de antes do fluxo de implantação existir). Conta como histórico pra R2 e R3.
model ServicoExterno {
  id             String   @id @default(uuid())
  fichaId        String
  ficha          Ficha    @relation(fields: [fichaId], references: [id], onDelete: Cascade)
  paroquiaNome   String   // texto livre — a outra paróquia pode nem estar no sistema
  numeroEncontro Int
  equipeId       String
  equipe         Equipe   @relation(fields: [equipeId], references: [id])
  coordenou      Boolean  @default(false)
  createdAt      DateTime @default(now())

  @@index([fichaId])
}
```

Só para Ficha do Jovem (casais não têm esse caso hoje, YAGNI). O isolamento (R7) vem da ficha: toda
operação confere antes que a ficha é da paróquia do token, com o mesmo `findOne(id, paroquiaId)` do
`fichas.service.ts`.

### Endpoints (módulo `fichas`)

- `GET /fichas/:id/servicos-externos` — lista
- `POST /fichas/:id/servicos-externos` — `{ paroquiaNome, numeroEncontro (≥1), equipeId, coordenou? }`
- `DELETE /fichas/:id/servicos-externos/:servicoId` — remove (404 se não for daquela ficha)

Ficam no `FichasController`, com os mesmos `ParoquiaScopeGuard` + `@ParoquiaAtual()` das outras
rotas de ficha. O Conselho tem o mesmo acesso que já tem às fichas hoje (o spec de isolamento cobre
isso).

### Histórico de equipes

`historicoEquipes` continua devolvendo as alocações. O client busca os serviços externos à parte e
`historico-equipes-section` mostra as duas listas juntas, ordenadas por encontro, com o nome da
paróquia de origem, a equipe e "Coordenação" quando `coordenou`. Item externo tem botão remover
(com confirmação inline, sem `window.confirm`).

### Regras

- **R2** (`alocacoes.service.ts`, avisos da pessoa alocada; `sugestoes-montagem.service.ts`,
  `vezesNaEquipe`): soma `ServicoExterno` da mesma equipe às vezes servidas.
- **R3:** serviço externo na equipe coloca a pessoa no **Grupo A** daquela equipe (vale como
  equipista ou coordenação). Serviço externo no **Comando Geral** coloca no **Grupo B**. Isso vale
  nas sugestões de coordenador e no aviso "Nunca serviu nesta equipe".

### Tela

No Histórico de equipes da ficha: botão "Adicionar serviço em outra paróquia" abre um Dialog
(shadcn) com Paróquia (texto), Nº do encontro (número), Equipe (select das 16) e "Coordenou" (switch).

## Parte 3: carga em produção

Só depois do PR mergeado e publicado na `producao` (PR `main` → `producao`, a pedido do Lucas).

1. **Acesso:** o Conselho cadastra a paróquia "Basílica Santuário Nossa Senhora das Dores" com o
   e-mail `seguepnsdd@gmail.com` pela tela do Conselho. O link de criar senha vai para esse e-mail.
2. **Script** `server/prisma/import-fichas-csv.ts` (`npm run prisma:import-fichas`):
   - Argumentos: `--arquivo`, `--login-paroquia`, `--sexos M,F,...` (ordem da planilha),
     `--ano-provisorio 2000`, `--paroquia-servico PSCJ`, `--encontro-servico 17`, `--gravar`.
     Sem `--gravar`, só imprime a prévia.
   - Endereço `"Rua X, 488 – Bairro, Cidade - UF"` → `logradouro`, `numero`, `bairro`, `cidade`,
     `estado`. Se não casar com o padrão, vai inteiro em `logradouro` e a prévia avisa.
   - Nascimento `dd/mm` + ano provisório. `email` e `telefone` como estão.
   - `observacoes`: origem ("Sementeira — vivenciou na PSCJ" / "Transferência") + "Ano de nascimento
     provisório (importação 30/11/2026)".
   - `servico_xvii_pscj` não vazio → `ServicoExterno` (PSCJ, 17, equipe). O nome é casado com as 16
     equipes ignorando acento e caixa ("Animação" → "Equipe da Animação"). Equipe não encontrada
     aborta antes de gravar.
   - Idempotente: pula a ficha se já existir uma com o mesmo `nomeCompleto` na paróquia.
   - Tudo numa transação. No fim, imprime a lista das fichas com ano provisório.
   - Lógica de parse em funções puras testáveis (`server/prisma/import-fichas-csv.lib.ts`).
3. O Lucas roda o script com a `DATABASE_URL` de produção (`! ...` no terminal), primeiro sem
   `--gravar`.

## Testes

- Server: spec de R5 com `numeroEncontro` nulo. Spec de R2/R3 contando `ServicoExterno` (aviso e
  sugestões, incluindo Comando Geral → Grupo B). Spec dos endpoints: isolamento entre paróquias e
  Conselho sem escrita. Spec do parser do CSV.
- Client: `ficha-form.test` salvando sem encontro/cor. `historico-equipes-section.test` com item
  externo.

## Fora do escopo

- Decidir se os campos voltam a ser obrigatórios (vem depois da validação do pessoal).
- Serviço externo para casais.
- Exportação/.xlsx (#58).
