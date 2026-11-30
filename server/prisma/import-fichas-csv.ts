import 'dotenv/config';
import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { PrismaClient, RoleUsuario } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { casarEquipe, montarFicha, parseCsv, parseEndereco } from '../src/common/import/fichas-csv';

// Carga de fichas de jovens a partir de planilha (design de 30/11/2026). Seguro de rodar em
// produção: só cria Ficha + ServicoExterno na paróquia indicada, pula nome que já existe nela e
// grava tudo numa transação. Sem --gravar, só mostra a prévia.
//
// Uso: dentro de /server, com DATABASE_URL apontando pro banco certo:
//   npm run prisma:import-fichas -- --arquivo planilha.csv --login-paroquia email@paroquia \
//     --sexos M,F,F --ano-provisorio 2000 --paroquia-servico PSCJ --encontro-servico 17 [--gravar]
// Colunas: tipo,nome,email,endereco,nascimento (dd/mm),telefone,servico_xvii_pscj (equipe ou vazio).
// --sexos segue a ordem das linhas da planilha (M = rapaz, F = moça).

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

const COLUNA_SERVICO = 'servico_xvii_pscj';

async function main() {
  const { values: args } = parseArgs({
    options: {
      arquivo: { type: 'string' },
      'login-paroquia': { type: 'string' },
      sexos: { type: 'string' },
      'ano-provisorio': { type: 'string' },
      'paroquia-servico': { type: 'string' },
      'encontro-servico': { type: 'string' },
      gravar: { type: 'boolean', default: false },
    },
  });
  const faltando = [
    'arquivo',
    'login-paroquia',
    'sexos',
    'ano-provisorio',
    'paroquia-servico',
    'encontro-servico',
  ].filter((k) => !args[k as keyof typeof args]);
  if (faltando.length)
    throw new Error(`Faltam argumentos: ${faltando.map((k) => `--${k}`).join(', ')}`);

  const linhas = parseCsv(readFileSync(args.arquivo!, 'utf8'));
  const sexos = args.sexos!.split(',').map((s) => s.trim().toUpperCase());
  if (sexos.length !== linhas.length) {
    throw new Error(`--sexos tem ${sexos.length} valores, a planilha tem ${linhas.length} linhas.`);
  }
  if (sexos.some((s) => s !== 'M' && s !== 'F')) throw new Error('--sexos aceita só M ou F.');
  const anoProvisorio = Number(args['ano-provisorio']);
  const encontroServico = Number(args['encontro-servico']);
  const paroquiaServico = args['paroquia-servico']!;

  const usuario = await prisma.usuario.findUnique({
    where: { login: args['login-paroquia']! },
    include: { paroquia: true },
  });
  if (!usuario || usuario.role !== RoleUsuario.PAROQUIA || !usuario.paroquia) {
    throw new Error(`Nenhuma conta de paróquia com o login ${args['login-paroquia']}.`);
  }
  const paroquia = usuario.paroquia;
  const equipes = await prisma.equipe.findMany({ select: { id: true, nome: true } });

  const itens = linhas.map((linha, i) => {
    const servico = linha[COLUNA_SERVICO]?.trim();
    const equipeId = servico ? casarEquipe(servico, equipes) : undefined;
    if (servico && !equipeId)
      throw new Error(`Linha ${i + 2}: equipe "${servico}" não encontrada.`);
    const ficha = montarFicha(linha, {
      sexo: sexos[i] === 'M' ? 'RAPAZ' : 'MOCA',
      anoProvisorio,
      dataImportacao: new Date().toLocaleDateString('pt-BR'),
      paroquiaServico,
    });
    return { ficha, servico, equipeId, enderecoCasou: parseEndereco(linha.endereco ?? '').casou };
  });

  console.log(`\nParóquia: ${paroquia.nome} (${linhas.length} linhas)\n`);
  console.table(
    itens.map(({ ficha, servico }) => ({
      nome: ficha.nomeCompleto,
      sexo: ficha.sexo,
      nascimento: ficha.dataNascimento.toISOString().slice(0, 10),
      endereco: [ficha.logradouro, ficha.numero, ficha.bairro, ficha.cidade, ficha.estado]
        .filter(Boolean)
        .join(' | '),
      servico: servico ? `${paroquiaServico} ${encontroServico}º · ${servico}` : '—',
    })),
  );
  for (const { ficha, enderecoCasou } of itens) {
    if (!enderecoCasou)
      console.warn(`Aviso: endereço de ${ficha.nomeCompleto} fora do padrão — vai inteiro na rua.`);
  }

  if (!args.gravar) {
    console.log('\nPrévia — nada foi gravado. Rode de novo com --gravar para importar.');
    return;
  }

  const criadas = await prisma.$transaction(
    async (tx) => {
      const nomes: string[] = [];
      for (const { ficha, equipeId } of itens) {
        const existe = await tx.ficha.findFirst({
          where: { paroquiaId: paroquia.id, nomeCompleto: ficha.nomeCompleto },
          select: { id: true },
        });
        if (existe) {
          console.log(`Pulada (já existe): ${ficha.nomeCompleto}`);
          continue;
        }
        const criada = await tx.ficha.create({ data: { ...ficha, paroquiaId: paroquia.id } });
        if (equipeId) {
          await tx.servicoExterno.create({
            data: {
              fichaId: criada.id,
              paroquiaNome: paroquiaServico,
              numeroEncontro: encontroServico,
              equipeId,
            },
          });
        }
        nomes.push(ficha.nomeCompleto);
      }
      return nomes;
      // Neon (produção) está longe: 2–3 idas ao banco por linha estouram o padrão de 5 s do Prisma.
    },
    { timeout: 60_000, maxWait: 10_000 },
  );

  console.log(
    `\n${criadas.length} ficha(s) criada(s). Com ano de nascimento provisório (${anoProvisorio}):`,
  );
  for (const nome of criadas) console.log(`  - ${nome}`);
}

main()
  .catch((err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
