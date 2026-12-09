# SGM Core — Deploy e operação

Runbook técnico: como a produção está montada, o que precisa estar configurado em cada painel e
como conferir que está tudo funcionando. Para quem **não** é técnico, ver [`sucessao.md`](./sucessao.md).

> **Sobre a confiabilidade deste documento.** O repositório não tem `render.yaml` nem `vercel.json`:
> a configuração de deploy vive só nos painéis do Render e da Vercel. Tudo marcado com **[confirmar]**
> é o que o código _exige_ ou o comando _esperado_ pelos scripts do `package.json`, mas que ninguém
> verificou no painel. Ao confirmar, troque a marca pelo valor real.

## 1. Visão geral

```
Navegador ──► Vercel (client, Next.js 16) ──► Render (server, NestJS 11) ──► Neon (Postgres 16)
                                                       │
                                                       └──► AWS S3 (fotos 3x4 e PDFs de Quadrante)
```

| Peça     | Serviço | O que roda                                         |
| -------- | ------- | -------------------------------------------------- |
| Client   | Vercel  | `/client` — build `next build`                     |
| Server   | Render  | `/server` — `nest build` + `node dist/main`        |
| Banco    | Neon    | Postgres gerenciado, backup automático do provedor |
| Arquivos | AWS S3  | Bucket privado — fotos e Quadrantes                |
| Erros    | Sentry  | Opcional — inativo até existir DSN                 |

## 2. Configuração esperada em cada painel

**Branch de deploy: `producao`** (confirmado em 04/11/2026) — Render e Vercel publicam a partir dela,
não da `main`. A `main` é onde os PRs de trabalho entram; um merge na `main` **não vai pro ar sozinho**.
Ver seção 4.

### Render (server)

| Campo          | Valor esperado                                                                      |
| -------------- | ----------------------------------------------------------------------------------- |
| Diretório raiz | `server` **[confirmar]**                                                            |
| Node           | 20 ou superior (o CI usa 20)                                                        |
| Build          | `npm ci && npx prisma generate && npm run build` **[confirmar]**                    |
| Migrations     | `npx prisma migrate deploy` — no build ou como _pre-deploy command_ **[confirmar]** |
| Start          | `npm run start:prod` (`node dist/main`) **[confirmar]**                             |
| Health check   | `GET /health` (responde 200 só se o Postgres estiver conectado)                     |

Sem `npx prisma generate` o build falha com dezenas de erros de tipo (`RoleUsuario`, `PrismaService`).

### Vercel (client)

| Campo          | Valor esperado                                      |
| -------------- | --------------------------------------------------- |
| Diretório raiz | `client` **[confirmar]**                            |
| Framework      | Next.js (detectado automaticamente)                 |
| Build          | `npm run build` (padrão)                            |
| Node           | 22 ou superior (`engines` do `client/package.json`) |

## 3. Variáveis de ambiente

Lista completa, com descrição, em [`readme.md`](../readme.md#variáveis-de-ambiente). O que **muda de
comportamento em produção** e por isso merece atenção:

**No Render:**

- **`NODE_ENV=production` — obrigatória.** É ela que faz o cookie de sessão sair `SameSite=None; Secure`
  (`server/src/common/auth/cookie.ts`). Como Render e Vercel são domínios diferentes, sem isso o
  navegador descarta o cookie e o login "funciona" no servidor mas o usuário volta pra tela de login.
  Também desliga o `pino-pretty` (só de desenvolvimento).
- **`CORS_ORIGINS`** com a URL exata do client na Vercel (com `https://`, sem barra final).
  **Obrigatória em produção** — sem ela o server nem sobe (vazio refletiria qualquer origem). Também
  é a lista usada contra CSRF: POST/PATCH/DELETE vindos de outra origem levam 403. Se o client
  tiver mais de uma URL (domínio próprio + `*.vercel.app`, preview), liste todas separadas por
  vírgula — uma URL faltando aparece como 403 "Origem não permitida" ao salvar qualquer coisa.
- **`JWT_SECRET`** — valor forte e único, diferente do de desenvolvimento. Trocar invalida todas as
  sessões abertas (todo mundo precisa logar de novo), o que é seguro, só incômodo.
- **`DATABASE_URL`** do Neon (a connection string do painel deles).
- **`AWS_REGION`, `S3_BUCKET_NAME`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`** — usuário IAM com
  acesso _só_ àquele bucket.
- **`EMAIL_REMETENTE`, `SMTP_USUARIO`, `SMTP_SENHA`** — envio do e-mail com o link de criar/redefinir
  senha, por SMTP. **Obrigatórias na prática:** paróquia nova só cria a senha por esse link (primeiro
  acesso), então sem elas **nenhuma paróquia nova consegue entrar** e ninguém recupera senha — a tela diz
  "enviamos", mas o server só registra erro no log (`Envio de e-mail não configurado`).
  Hoje o envio sai de um **Gmail só do sistema** (sem domínio próprio, o Amazon SES não sai do sandbox e
  só entregaria para endereços verificados um a um — decisão de 01/12/2026):
  1. Na conta Google do sistema (`sgmcore.crato@gmail.com`): Segurança → ativar a **verificação em duas
     etapas** → **Senhas de app** → criar uma ("SGM Core") e copiar o código de 16 letras.
  2. No Render: `EMAIL_REMETENTE` = `SGM Core <sgmcore.crato@gmail.com>`, `SMTP_USUARIO` =
     `sgmcore.crato@gmail.com`, `SMTP_SENHA` = a senha de app (sem espaços).
  3. Testar com "Primeiro acesso ou esqueceu a senha?" na tela de login. Falha aparece no log como
     `Falha ao enviar e-mail ...` (ex.: `Invalid login` = senha de app errada ou revogada).
     Limite do Gmail: ~500 e-mails/dia, muito acima do uso. Para trocar de provedor (ou usar um domínio
     próprio no futuro), `SMTP_HOST` e `SMTP_PORTA` (padrão `smtp.gmail.com` / `465`).
- **`CLIENT_URL`** — opcional. URL do client usada no link do e-mail; sem ela, vale a primeira
  URL do `CORS_ORIGINS`.
- **`SENTRY_DSN`** — opcional. Sem ela, nenhum erro é reportado.

**Na Vercel:**

- **`NEXT_PUBLIC_API_URL`** — URL do server no Render. Variáveis `NEXT_PUBLIC_*` são **embutidas no build**:
  mudar o valor no painel **não tem efeito até fazer um novo deploy**.
- **`NEXT_PUBLIC_SENTRY_DSN`** — opcional, mesma regra de build.

## 4. Deploy de uma mudança

Duas etapas: o trabalho entra na `main`; ir pro ar é um PR separado, `main` → `producao`.

1. Abrir PR da branch de trabalho pra `main`; o CI (lint, typecheck, testes, build, E2E) precisa passar.
   Fazer merge. **Nada vai pro ar ainda.**
2. Quando quiser publicar, abrir PR **`main` → `producao`**
   (`https://github.com/Lucassec1/sgm-core/compare/producao...main?expand=1`). A descrição do PR deve
   listar o que vai junto — pode ser mais de um PR acumulado da `main`.
3. **Antes de mergear**, conferir no que vai junto:
   - **Mudou o schema (`server/prisma/schema.prisma`)?** A migration precisa rodar no Neon _antes_ (ou
     junto com) o novo server — se o Render não roda `npx prisma migrate deploy` sozinho (ver tabela da
     seção 2), aplicar à mão contra o Neon primeiro. Server novo com banco velho = erro 500 em toda
     requisição logada. Migrations destrutivas (remover coluna) exigem duas etapas — primeiro parar de
     usar a coluna, depois removê-la.
   - **Variável de ambiente nova ou obrigatória?** Cadastrar no painel antes (seção 3) — sem
     `CORS_ORIGINS`, por exemplo, o server nem sobe.
4. Fazer merge na `producao`. Render e Vercel disparam o deploy sozinhos (se não dispararem, disparar
   manualmente nos dois painéis) e confirmar que os dois ficaram verdes.
5. Rodar o checklist da seção 5.

Nunca faça commit direto na `producao` nem merge de outra branch nela: ela só recebe a `main`. Assim
ela fica sempre igual a algum ponto da `main` (`git log origin/producao..origin/main` mostra o que
ainda não foi publicado), e voltar uma versão é reverter o merge na `producao`.

**Nunca rode `npm run prisma:seed` contra o banco de produção** — ele cria fichas e casais falsos.

## 5. Checklist pós-deploy

Rápido, de fora, sem criar dados:

- [ ] `GET <url-do-render>/health` → **200**. Se der 503, o server subiu mas não alcança o Postgres
      (`DATABASE_URL` errada ou Neon indisponível).
- [ ] Uma rota protegida sem sessão (ex.: `GET <url-do-render>/fichas`) → **401** (o guard global está ativo).
- [ ] Abrir o client na Vercel, fazer login com uma credencial real → chega no dashboard e **continua
      logado ao recarregar a página** (prova que o cookie `SameSite=None` foi aceito entre domínios).
- [ ] No DevTools do navegador → Application → Cookies: o cookie de sessão está marcado **HttpOnly**,
      **Secure** e **SameSite=None**.
- [ ] Nenhum erro de CORS no console do navegador (se aparecer, o `CORS_ORIGINS` está errado).
- [ ] Abrir uma ficha e o quadro de uma montagem, e conferir que carregam dados.
- [ ] Enviar uma foto de teste numa ficha de teste e conferir que aparece (exercita o S3 — a única parte
      que os testes automáticos não cobrem de verdade). Depois remover a foto.
- [ ] `GET <url-do-render>/docs` e `/docs-json` → **404**. O Swagger só existe fora de produção (expõe o mapa
      completo de rotas). **Se responder 200, o `NODE_ENV=production` não está definido no Render** — o mesmo
      erro que faz o cookie de sessão ser rejeitado entre Render e Vercel (seção 3). Vale como teste rápido
      de que a variável está certa. Para consultar a API, use o Swagger local (`docker-compose up` → `/docs`).

## 6. Primeira conta de Conselho em produção

Não existe cadastro público. A primeira conta nasce por script, de dentro de `/server`, com a
`DATABASE_URL` de produção (idempotente por `login`, não mexe em fichas nem montagens):

```bash
SEED_CONSELHO_LOGIN=... SEED_CONSELHO_SENHA='...' SEED_CONSELHO_NOME='...' \
  npm run prisma:seed:bootstrap-conselho
```

Depois, essa conta cadastra as paróquias pela interface (nome + e-mail da paróquia; a paróquia cria a
senha no primeiro acesso). Contas de paróquia antigas, com login que não é e-mail (ex.: `paroquia-x`),
continuam entrando com a senha atual — mas o Conselho deve trocar o login pelo e-mail da paróquia
("Trocar e-mail") pra ela conseguir recuperar a senha sozinha. A tela do Conselho marca essas contas.

### Importar fichas de jovens de uma planilha

Carga inicial de uma paróquia já cadastrada (ex.: Basílica, 30/11/2026). De dentro de `/server`,
com a `DATABASE_URL` de produção. Rode **primeiro sem `--gravar`** (só mostra a prévia):

```bash
npm run prisma:import-fichas -- --arquivo planilha.csv --login-paroquia email@paroquia \
  --sexos M,F,... --ano-provisorio 2000 --paroquia-servico PSCJ --encontro-servico 17 [--gravar]
```

Colunas: `tipo,nome,email,endereco,nascimento (dd/mm),telefone,servico_xvii_pscj`. `--sexos` segue a
ordem das linhas. Pula nome que já existe na paróquia e grava tudo numa transação; o serviço da
planilha vira "serviço em outra paróquia" na ficha. **Nunca** use o `prisma:seed` em produção.

### Paróquia de teste (São Carlo Acutis)

Conta pra quem quiser experimentar o sistema em produção sem rodar nada local (03/12/2026). Cria a
"Paróquia São Carlo Acutis" com 232 jovens e 60 casais (todos com nomes diferentes), os encontros
I a III finalizados com o histórico de quem serviu onde, e a montagem do IV em andamento com 43
pessoas. De dentro de `/server`, com a `DATABASE_URL` de produção:

```bash
SEED_TESTE_LOGIN=teste.acutis@example.com SEED_TESTE_SENHA='...' npm run prisma:seed:paroquia-teste
```

Só mexe nessa paróquia e nessa conta. Se ela já tiver dados, o script recusa — `-- --recriar` apaga
os dados dela e gera tudo de novo (útil pra limpar o que o pessoal testou). Login com
`@example.com` de propósito: "esqueci a senha" não manda e-mail pra ninguém. A paróquia aparece na
lista do Conselho como qualquer outra.

## 7. Limites do plano gratuito — o que confirmar nos painéis

Esses itens dependem do plano contratado e mudam com o tempo; **confira nos painéis** em vez de confiar
em números escritos aqui:

- **Render free hiberna** depois de um período sem requisições, e a primeira requisição depois disso
  demora (dezenas de segundos). Para a equipe dirigente isso parece "o site caiu". Opções: plano pago,
  ou um monitor externo que faça ping em `/health` periodicamente.
- **Neon free:** confira o período de retenção do backup/restore no plano atual e o limite de
  armazenamento. Considere agendar, além do backup do provedor, uma exportação periódica (o botão de
  CSV do dashboard cobre o essencial para quem não é técnico).
- **S3:** ative _versioning_ no bucket se quiser poder recuperar uma foto apagada por engano. O bucket
  deve permanecer **privado**.
- **Sentry:** sem DSN nos dois lados, ninguém fica sabendo de erros em produção.

## 8. Quando algo quebra

| Sintoma                                           | Onde olhar primeiro                                                             |
| ------------------------------------------------- | ------------------------------------------------------------------------------- |
| Site "lento / não abre" na primeira visita do dia | Render free hibernando (seção 7). Esperar ~1 min e recarregar.                  |
| Loga, mas volta pra tela de login                 | `NODE_ENV=production` ausente no Render, ou `CORS_ORIGINS` sem a URL do client. |
| Erro de CORS no console                           | `CORS_ORIGINS` (seção 3). Conferir `https://`, e barra final.                   |
| `/health` retorna 503                             | `DATABASE_URL`, ou Neon fora do ar / pausado.                                   |
| Foto/Quadrante não sobe ou não aparece            | Credenciais e região do S3, permissões do usuário IAM, nome do bucket.          |
| Client chama a API errada depois de trocar de URL | `NEXT_PUBLIC_API_URL` é do build — fazer novo deploy na Vercel.                 |
| Todo mundo foi deslogado                          | `JWT_SECRET` mudou (esperado) ou a sessão de 12h expirou.                       |
| Build do server falha com erros de tipo do Prisma | Faltou `npx prisma generate` no comando de build.                               |

Logs do server: painel do Render (logs estruturados em JSON, via `nestjs-pino`). Erros: Sentry, se o DSN
estiver configurado.
