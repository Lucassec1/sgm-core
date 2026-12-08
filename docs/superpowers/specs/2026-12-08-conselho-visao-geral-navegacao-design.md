# Conselho: Visão geral, barra lateral e telas mais limpas — design

Data: 08/12/2026 · Branch: `feat/conselho-visao-geral`

## Objetivo

Deixar a área do Conselho com a mesma cara e organização da área da equipe dirigente. Hoje ela é um
cabeçalho com dois links. A primeira tela é uma grade de paróquias que mistura navegação com gestão
de conta, e o Conselho precisa abrir paróquia por paróquia pra saber como estão os encontros. O
trabalho do Conselho (R8) é acompanhar as montagens, então a primeira tela passa a responder
"como estão os encontros agora?".

## Decisões do Lucas (08/12/2026)

1. Seguir as seis sugestões: Visão geral, barra lateral, gestão de conta separada da navegação,
   página da paróquia com identidade, resumo no topo da montagem e números romanos.
2. **Sem destaque automático de "precisa de atenção".** A Visão geral só mostra o andamento. Nas
   palavras dele: tudo tem que estar pronto uns 3 meses antes, então o Conselho lê os números e
   julga.

## Fora do escopo

- Destaque ou alerta automático.
- Página central com todas as observações.
- Qualquer acesso a fichas (R8).
- Mudanças nas telas da equipe dirigente. Elas são a referência, não mudam.
- A tela de Implantações. Só entra na barra lateral, com o conteúdo como está.

## Parte 1: Estrutura e navegação

- **Barra lateral.** `client/app/(conselho)/layout.tsx` passa a usar `SidebarProvider` +
  `SidebarInset`, igual ao `(app)/layout.tsx`, com um componente novo
  `client/components/conselho/conselho-sidebar.tsx`. Ele tem as mesmas peças do `AppSidebar` (logo
  "SGM Core", recolhível em ícones, `ContaMenu` no rodapé) e três itens:
  - **Visão geral** (`/conselho`, ícone `LayoutDashboard`);
  - **Paróquias** (`/conselho/paroquias`, ícone `Church`);
  - **Implantações** (`/conselho/implantacoes`, ícone `Sprout`).

  O item ativo segue a regra do `AppSidebar`. O cabeçalho fino fica com `SidebarTrigger` +
  "SGM Core · Conselho". A guarda de sessão (só role CONSELHO) não muda.

- **Rotas.** `/conselho` vira a Visão geral. A grade atual sai de lá e vira a lista de Paróquias em
  `/conselho/paroquias`. `/conselho/paroquias/[id]` e `/conselho/montagem/[id]` continuam onde estão.
  O login do Conselho continua caindo em `/conselho`.
- **Caminho de volta.** Componente novo `client/components/conselho/trilha.tsx`, uma lista de links
  separados por `›` com `aria-label="Caminho"`. O último item não é link e tem
  `aria-current="page"`. Uso:
  - Paróquia: _Paróquias › {nome}_;
  - Montagem: _Paróquias › {nome} › {IV} Encontro_.
- **Romano.** Todo título ou rótulo de encontro na área do Conselho usa `romano(numeroEncontro)` de
  `client/lib/utils.ts` + " Encontro" (ex.: "IV Encontro"). As telas da equipe dirigente não mudam.

## Parte 2: Telas

### Visão geral (`/conselho`)

Três blocos, nessa ordem:

1. **Em andamento.** Um card por montagem `EM_ANDAMENTO` de qualquer paróquia, em ordem de data do
   encontro (o mais próximo primeiro). Cada card mostra:
   - o nome da paróquia (título) e "IV Encontro · 20/02/2027";
   - os dias até o encontro: "faltam 75 dias", "é hoje" ou "passou há 3 dias" (texto neutro, sem
     cor de alerta);
   - a barra de preenchimento (`Progress`) e "123 de 179 aceitos". Embaixo, menor:
     "+20 convidados ou em rascunho" quando houver;
   - "Círculos fechados" (✓) ou "Círculos em aberto";
   - a última movimentação: "última movimentação há 2 dias" (`Intl.RelativeTimeFormat('pt-BR')`,
     em dias; menos de 1 dia vira "hoje"; o projeto não tem date-fns e não precisa). "Sem
     movimentação" quando o log estiver vazio;
   - as observações do Conselho, quando houver ("3 observações do Conselho");
   - o botão "Abrir montagem", que leva a `/conselho/montagem/{id}`.

   Vazio: "Nenhuma paróquia está montando um encontro agora."

2. **Sem encontro em andamento.** Uma linha só com o nome das paróquias que não têm montagem em
   andamento, cada nome linkando pra página da paróquia. Some quando a lista estiver vazia.
3. **Finalizados.** `<details>` recolhido: "Encontros finalizados (N)". Dentro, uma linha por
   montagem finalizada: paróquia · IV Encontro · data, com link pra montagem. Do mais recente pro
   mais antigo, no máximo 20.

### Paróquias (`/conselho/paroquias`)

- `PageHeader` "Paróquias" com a ação `NovaParoquiaDialog`, como hoje.
- Uma lista (linhas, não grade de cards), uma por paróquia:
  - nome (link pra página da paróquia);
  - "IV Encontro em andamento" ou "Sem encontro em andamento";
  - etiqueta discreta do acesso: "Acesso ativo", "Aguardando primeiro acesso" ou "Sem conta".
- As ações de conta (trocar e-mail, redefinir acesso) e o aviso de login antigo saem daqui e vão
  pro bloco Acesso da página da paróquia.

### Paróquia (`/conselho/paroquias/[id]`)

- Trilha _Paróquias › {nome}_. `PageHeader` com o nome da paróquia (hoje o título é só
  "Montagens").
- **Encontros:** lista do mais recente pro mais antigo. Cada linha tem IV Encontro, data, status
  (`MontagemStatusBadge`) e link pra montagem. Vazio: "Esta paróquia ainda não tem encontros no
  sistema."
- **Acesso:** um card com o e-mail (login), a situação, o aviso de login antigo quando for o caso, e
  os botões `TrocarEmailParoquiaDialog` e `RedefinirAcessoButton` (os mesmos componentes de hoje).
  Sem conta: "Sem conta cadastrada."
- Os dados vêm de `GET /paroquias` (já tem o nome e a conta) + `GET /conselho/montagens?paroquiaId=`.
  Sem rota nova.

### Montagem (`/conselho/montagem/[id]`)

- Trilha _Paróquias › {nome} › IV Encontro_. O título passa a "IV Encontro".
- **Resumo no topo** (acima das abas): preenchimento geral (barra + "X de Y aceitos"), os convites
  por status (rascunho, convidado, aceito, recusado/desistiu), Círculos fechados ou em aberto, e os
  dias até o encontro. Calculado no client a partir da montagem que a página já carrega (as vagas
  vêm com as alocações), com `resumoEquipe` de `client/lib/montagem.ts`. Sem rota nova.
- **Filtro "Só equipes com pendência"** na aba Encontro: um `Checkbox` com rótulo. Marcado, esconde
  as equipes fechadas (todo mundo aceitou). Começa desmarcado. Com tudo fechado e o filtro marcado:
  "Todas as equipes estão fechadas."

## Parte 3: Servidor

### `GET /conselho/visao-geral` (novo, `ConselhoMontagensController` ou controller irmão, com `RolesGuard` + `@Roles(CONSELHO)`)

Resposta:

```ts
{
  emAndamento: {
    id: string;
    numeroEncontro: number;
    data: string;
    paroquia: {
      id: string;
      nome: string;
    }
    totalVagas: number; // casais + rapazes + moças + jovens de todas as vagas
    aceitas: number; // alocações ACEITO
    ocupadas: number; // alocações RASCUNHO + CONVIDADO + ACEITO
    circulosFechados: boolean; // equipe ehCirculos com ao menos 1 alocação ativa e todas ACEITO
    ultimaMovimentacao: string | null; // createdAt do LogAtividade mais recente
    observacoes: number; // ObservacaoMontagem da montagem
  }
  []; // ordenado por data asc
  semEncontro: {
    id: string;
    nome: string;
  }
  []; // paróquias sem montagem EM_ANDAMENTO, por nome
  finalizadas: {
    id: string;
    numeroEncontro: number;
    data: string;
    paroquia: {
      id: string;
      nome: string;
    }
  }
  []; // data desc, take 20
}
```

- A conta de vagas, aceitos e Círculos segue as mesmas regras do quadro da paróquia
  (`resumoEquipe` no client, `circulosFechado` em `(app)/montagem/[id]/page.tsx`), pra os números
  baterem nas duas telas. A lógica fica numa função pura `resumirMontagem(vagas)` em
  `server/src/modules/conselho/resumo-visao-geral.ts`, testada isoladamente.
- Consultas: as montagens em andamento com `vagas { quantidades, equipe.ehCirculos, alocacoes { status } }`
  (só status, nenhum dado de ficha: R8), `_count.observacoes` e o `logs` mais recente (`take: 1`,
  `orderBy createdAt desc`). Com 13 paróquias, no máximo ~13 montagens em andamento. Sem paginação.

### `GET /paroquias` (já existe, `ParoquiasService`)

Cada paróquia ganha `encontroEmAndamento: { id: string; numeroEncontro: number } | null`. É o que a
lista de Paróquias mostra. O resto da resposta não muda (o hash da senha continua sem sair).

### Testes (server)

- `resumo-visao-geral.spec.ts`:
  - soma casais + jovens;
  - conta só ACEITO em `aceitas`;
  - RASCUNHO, CONVIDADO e ACEITO em `ocupadas`;
  - RECUSADO, DESISTIU e SUBSTITUIDO fora das duas;
  - Círculos sem ninguém = em aberto;
  - Círculos com um CONVIDADO = em aberto;
  - Círculos todos ACEITO = fechados.
- `conselho.service.spec.ts`:
  - `visaoGeral` separa em andamento, sem encontro e finalizadas;
  - ordena em andamento por data asc;
  - `ultimaMovimentacao` null sem log;
  - finalizadas limitadas a 20.
- `paroquias.service.spec.ts`: `encontroEmAndamento` preenchido ou null.

## Testes (client e E2E)

- Vitest:
  - `conselho-sidebar`: três itens, ativo certo;
  - `trilha`: links e `aria-current`;
  - Visão geral: card com os números, texto dos dias (faltam/é hoje/passou), bloco sem encontro,
    finalizados recolhidos;
  - lista de Paróquias: encontro em andamento e etiqueta de acesso;
  - página da Paróquia: bloco Acesso com os botões;
  - resumo da montagem e filtro "Só equipes com pendência".
- E2E (`e2e/conselho.spec.ts`):
  - o Conselho cai na Visão geral e vê o encontro criado no teste em "Em andamento";
  - abre pelo card;
  - a trilha volta pra paróquia;
  - o fluxo de cadastrar paróquia passa a começar em `/conselho/paroquias`.
  - **Sem login novo** (o limite é de 10 logins por minuto na suíte).

## Regras

- **R8:** só leitura de montagem. A Visão geral e a lista de Paróquias não trazem dado de ficha
  (só contagens por status). A gestão de conta (já existente) continua só do Conselho.
- **R7:** as rotas novas não aceitam `paroquiaId` pra escopo de escrita; são leitura cross-paróquia
  exclusiva do Conselho, como as que já existem.
- **R1–R6 e R9:** não mudam.

## Deploy

Sem migration e sem variável de ambiente nova. Publicar com o PR `main` → `producao` de sempre.
