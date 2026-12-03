import 'dotenv/config';
import {
  CorCirculo,
  Prisma,
  PrismaClient,
  RoleUsuario,
  Sexo,
  StatusConvite,
  TipoPessoa,
} from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import * as bcrypt from 'bcrypt';

// Paróquia de TESTE em produção, pro pessoal das paróquias experimentar o sistema sem rodar nada
// local: 3 encontros finalizados (I a III), com fichas de jovens e casais (todos os nomes
// diferentes) e o histórico de quem serviu em cada equipe, mais a montagem do IV encontro em
// andamento com 43 pessoas alocadas. Diferente do seed.ts, é seguro rodar em produção: só mexe
// na paróquia PAROQUIA_NOME e na conta SEED_TESTE_LOGIN — nunca em outra paróquia.
//
// Escreve direto no banco (não passa pelas Services), então os dados já nascem coerentes com
// as regras: ninguém serve duas vezes no mesmo encontro, só serve quem já vivenciou antes,
// coordenação de jovem vem de quem já serviu na equipe ou foi Equipe Dirigente (R3), Círculos
// e Comando Geral saem na frente no IV (R4) e o sorteio é com semente fixa (mesma massa sempre).
//
// Uso, dentro de /server, com DATABASE_URL apontando pro banco certo:
//   SEED_TESTE_LOGIN=email@exemplo SEED_TESTE_SENHA='senha' npm run prisma:seed:paroquia-teste
// Se a paróquia já tiver dados, recusa — `-- --recriar` apaga os dados DELA e gera de novo
// (desfaz o que o pessoal testou). Ver docs/deploy.md, seção 6.

const PAROQUIA_NOME = 'Paróquia São Carlo Acutis';
const AUTOR_LOG = 'Equipe dirigente';

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

// mulberry32 — sorteio reprodutível
let estado = 20261203;
function aleatorio() {
  estado = (estado + 0x6d2b79f5) | 0;
  let t = estado;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const inteiro = (min: number, max: number) => min + Math.floor(aleatorio() * (max - min + 1));
const sortear = <T>(lista: readonly T[]) => lista[Math.floor(aleatorio() * lista.length)];
const chance = (p: number) => aleatorio() < p;
function embaralhar<T>(lista: T[]) {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(aleatorio() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

const NOMES_M = [
  'Antônio',
  'Arthur',
  'Benício',
  'Bernardo',
  'Breno',
  'Bruno',
  'Caio',
  'Carlos',
  'Cauã',
  'Daniel',
  'Davi',
  'Diego',
  'Eduardo',
  'Elias',
  'Emanuel',
  'Enzo',
  'Fábio',
  'Felipe',
  'Francisco',
  'Gabriel',
  'Guilherme',
  'Gustavo',
  'Heitor',
  'Henrique',
  'Hugo',
  'Igor',
  'Isaac',
  'Ítalo',
  'Jonas',
  'José',
  'João',
  'Júlio',
  'Kauê',
  'Leonardo',
  'Lorenzo',
  'Lucas',
  'Luiz',
  'Marcelo',
  'Marcos',
  'Mateus',
  'Miguel',
  'Murilo',
  'Nicolas',
  'Otávio',
  'Paulo',
  'Pedro',
  'Rafael',
  'Renan',
  'Ricardo',
  'Rodrigo',
  'Samuel',
  'Sérgio',
  'Thiago',
  'Tomás',
  'Vicente',
  'Vinícius',
  'Vítor',
  'Wesley',
  'Yuri',
  'Zé Neto',
];
const NOMES_F = [
  'Alice',
  'Amanda',
  'Ana Clara',
  'Ana Júlia',
  'Beatriz',
  'Bianca',
  'Bruna',
  'Camila',
  'Carolina',
  'Cecília',
  'Clara',
  'Daniela',
  'Débora',
  'Eduarda',
  'Elisa',
  'Emanuelle',
  'Esther',
  'Fernanda',
  'Gabriela',
  'Giovana',
  'Helena',
  'Heloísa',
  'Isabel',
  'Isadora',
  'Jéssica',
  'Júlia',
  'Karina',
  'Lara',
  'Larissa',
  'Laura',
  'Letícia',
  'Lívia',
  'Luana',
  'Luíza',
  'Manuela',
  'Marina',
  'Maria Eduarda',
  'Maria Luíza',
  'Mariana',
  'Melissa',
  'Milena',
  'Natália',
  'Nicole',
  'Paula',
  'Priscila',
  'Rafaela',
  'Rebeca',
  'Sabrina',
  'Sara',
  'Sofia',
  'Stella',
  'Taís',
  'Tainá',
  'Valentina',
  'Vanessa',
  'Vitória',
  'Yasmin',
  'Lorena',
  'Joana',
  'Raquel',
];
const SOBRENOMES = [
  'Alencar',
  'Almeida',
  'Alves',
  'Andrade',
  'Araújo',
  'Barbosa',
  'Barros',
  'Batista',
  'Bezerra',
  'Brito',
  'Cardoso',
  'Carvalho',
  'Castro',
  'Cavalcante',
  'Correia',
  'Costa',
  'Cruz',
  'Dias',
  'Duarte',
  'Feitosa',
  'Fernandes',
  'Ferreira',
  'Freitas',
  'Gomes',
  'Gonçalves',
  'Holanda',
  'Leite',
  'Lima',
  'Macedo',
  'Machado',
  'Magalhães',
  'Martins',
  'Medeiros',
  'Melo',
  'Moreira',
  'Nascimento',
  'Nogueira',
  'Oliveira',
  'Pereira',
  'Pinheiro',
  'Queiroz',
  'Ribeiro',
  'Rocha',
  'Sampaio',
  'Santana',
  'Santos',
  'Silva',
  'Siqueira',
  'Soares',
  'Sousa',
  'Tavares',
  'Teixeira',
  'Vieira',
];
const BAIRROS = [
  'Centro',
  'Pimenta',
  'São Miguel',
  'Seminário',
  'Muriti',
  'Vila Alta',
  'Novo Crato',
];
const CORES = Object.values(CorCirculo);

// Nome completo que ninguém mais tem nesta massa — jovens, ele e ela dos casais, pais e mães.
const nomesUsados = new Set<string>();
function nomeUnico(sexo: 'M' | 'F') {
  for (;;) {
    const nome = `${sortear(sexo === 'M' ? NOMES_M : NOMES_F)} ${sortear(SOBRENOMES)} ${sortear(SOBRENOMES)}`;
    const [, s1, s2] = nome.split(' ').slice(-3);
    if (s1 === s2 || nomesUsados.has(nome)) continue;
    nomesUsados.add(nome);
    return nome;
  }
}

let telefoneSeq = 0;
const telefone = () =>
  `(88) 9${String(9100 + ((telefoneSeq++ * 37) % 800)).padStart(4, '0')}-${String(inteiro(1000, 9999))}`;
const emailDe = (nome: string) =>
  `${nome
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .split(' ')
    .filter((_, i, partes) => i === 0 || i === partes.length - 1)
    .join('.')}${inteiro(1, 99)}@example.com`;
const endereco = () => ({
  logradouro: `Rua ${sortear(SOBRENOMES)} ${sortear(SOBRENOMES)}`,
  numero: String(inteiro(10, 999)),
  bairro: sortear(BAIRROS),
  cidade: 'Crato',
  estado: 'CE',
  cep: `63${inteiro(100, 199)}-${inteiro(100, 999)}`,
});
const data = (iso: string) => new Date(`${iso}T12:00:00.000Z`);
const somarDias = (d: Date, dias: number) => new Date(d.getTime() + dias * 86_400_000);

// Encontros: I a III finalizados, IV em montagem (data no futuro).
const ENCONTROS = [
  { numero: 1, data: data('2025-07-19'), jovensVivenciando: 46 },
  { numero: 2, data: data('2026-01-24'), jovensVivenciando: 50 },
  { numero: 3, data: data('2026-07-18'), jovensVivenciando: 52 },
];
const ENCONTRO_IV = { numero: 4, data: data('2027-02-20'), jovensVivenciando: 50 };
const ALOCACOES_IV = 43;
// Quem serviu no I veio de fora: vivenciou na paróquia PSCJ.
const JOVENS_DE_FORA = 84;
const CASAIS = 60;

type Jovem = { id: string; sexo: Sexo; vivenciouAntesDe: number; ativa: boolean; ed: boolean };
type Casal = { id: string; ativa: boolean; ed: boolean };

async function apagarDadosDaParoquia(tx: Prisma.TransactionClient, paroquiaId: string) {
  const montagemId = {
    in: (await tx.montagem.findMany({ where: { paroquiaId } })).map((m) => m.id),
  };
  await tx.observacaoMontagem.deleteMany({ where: { montagemId } });
  await tx.quadranteArquivo.deleteMany({ where: { montagemId } });
  await tx.logAtividade.deleteMany({ where: { montagemId } });
  await tx.listaSubstituicao.deleteMany({ where: { montagemId } });
  await tx.alocacao.updateMany({
    where: { vagaMontagem: { montagemId } },
    data: { substituidaPorId: null },
  });
  await tx.alocacao.deleteMany({ where: { vagaMontagem: { montagemId } } });
  await tx.vagaMontagem.deleteMany({ where: { montagemId } });
  await tx.montagem.deleteMany({ where: { paroquiaId } });
  await tx.ficha.deleteMany({ where: { paroquiaId } }); // ServicoExterno sai em cascata
  await tx.fichaCasal.deleteMany({ where: { paroquiaId } });
}

async function main() {
  const login = process.env.SEED_TESTE_LOGIN?.trim().toLowerCase();
  const senha = process.env.SEED_TESTE_SENHA;
  const recriar = process.argv.includes('--recriar');
  if (!login || !senha) {
    throw new Error(
      'Defina SEED_TESTE_LOGIN e SEED_TESTE_SENHA (ver comentário no topo do arquivo).',
    );
  }
  if (senha.length < 8) throw new Error('SEED_TESTE_SENHA precisa ter pelo menos 8 caracteres.');

  const cargos = await prisma.cargo.findMany({ include: { equipe: true } });
  if (!cargos.length)
    throw new Error('Catálogo de equipes vazio — rode as migrations/seed de equipes antes.');

  const paroquias = await prisma.paroquia.findMany({ where: { nome: PAROQUIA_NOME } });
  if (paroquias.length > 1) throw new Error(`Mais de uma paróquia chamada "${PAROQUIA_NOME}".`);
  let paroquia = paroquias[0];

  const conta = await prisma.usuario.findUnique({ where: { login } });
  if (conta && (conta.role !== RoleUsuario.PAROQUIA || conta.paroquiaId !== paroquia?.id)) {
    throw new Error(`O login "${login}" já pertence a outra conta — escolha outro.`);
  }

  if (paroquia) {
    const [fichas, casais, montagens, implantacoes] = await Promise.all([
      prisma.ficha.count({ where: { paroquiaId: paroquia.id } }),
      prisma.fichaCasal.count({ where: { paroquiaId: paroquia.id } }),
      prisma.montagem.count({ where: { paroquiaId: paroquia.id } }),
      prisma.implantacao.count({
        where: { OR: [{ madrinhaId: paroquia.id }, { afilhadaId: paroquia.id }] },
      }),
    ]);
    if (implantacoes) throw new Error('A paróquia de teste está numa implantação — não mexo nela.');
    if ((fichas || casais || montagens) && !recriar) {
      throw new Error(
        `"${PAROQUIA_NOME}" já tem ${fichas} fichas, ${casais} casais e ${montagens} montagens. ` +
          'Rode com -- --recriar pra apagar os dados dela e gerar de novo.',
      );
    }
  }

  const senhaHash = await bcrypt.hash(senha, 10);
  const vagasPorEquipe = new Map<string, number>();

  await prisma.$transaction(
    async (tx) => {
      if (paroquia) await apagarDadosDaParoquia(tx, paroquia.id);
      else paroquia = await tx.paroquia.create({ data: { nome: PAROQUIA_NOME } });
      const paroquiaId = paroquia.id;

      await tx.usuario.upsert({
        where: { login },
        update: { senhaHash, ativo: true, senhaAlteradaEm: new Date() },
        create: { login, senhaHash, role: RoleUsuario.PAROQUIA, paroquiaId },
      });

      // ---- Fichas de jovens ----
      const grupos: { qtd: number; numero: number | null; deFora: boolean }[] = [
        { qtd: JOVENS_DE_FORA, numero: null, deFora: true },
        ...ENCONTROS.map((e) => ({ qtd: e.jovensVivenciando, numero: e.numero, deFora: false })),
      ];
      const jovens: Jovem[] = [];
      for (const grupo of grupos) {
        for (let i = 0; i < grupo.qtd; i++) {
          const sexo = i % 2 === 0 ? Sexo.RAPAZ : Sexo.MOCA;
          const nome = nomeUnico(sexo === Sexo.RAPAZ ? 'M' : 'F');
          const encontro = grupo.deFora ? null : ENCONTROS[grupo.numero! - 1];
          const ativa = !chance(0.04);
          // Equipe Dirigente (R3, Grupo B): 3 rapazes e 3 moças dos mais antigos.
          const ed = grupo.deFora && i < 6;
          const termo = chance(0.85);
          const ficha = await tx.ficha.create({
            data: {
              paroquiaId,
              nomeCompleto: nome,
              sexo,
              dataNascimento: data(
                `${inteiro(2000, 2008)}-${String(inteiro(1, 12)).padStart(2, '0')}-${String(inteiro(1, 28)).padStart(2, '0')}`,
              ),
              naturalidade: chance(0.8)
                ? 'Crato/CE'
                : sortear(['Juazeiro do Norte/CE', 'Barbalha/CE', 'Farias Brito/CE']),
              telefone: telefone(),
              email: chance(0.8) ? emailDe(nome) : null,
              ...endereco(),
              nomePai: chance(0.9) ? nomeUnico('M') : null,
              nomeMae: nomeUnico('F'),
              grauEscolaridade: sortear(['Médio', 'Superior']),
              situacaoEscolar: sortear(['Cursando', 'Concluído']),
              religiao: 'Católica',
              igrejaQueFrequenta: PAROQUIA_NOME,
              sacramentoBatismo: true,
              sacramentoEucaristia: chance(0.9),
              sacramentoCrisma: chance(0.6),
              nomeConvidante: chance(0.7) ? nomeUnico(chance(0.5) ? 'M' : 'F') : null,
              numeroEncontro: grupo.deFora ? inteiro(13, 17) : grupo.numero,
              paroquiaVivencia: grupo.deFora ? 'PSCJ' : null,
              corCirculo: sortear(CORES),
              situacao: ativa ? 'ATIVA' : 'INATIVA',
              motivoDesativacao: ativa ? null : sortear(['Mudou de cidade', 'Sem disponibilidade']),
              jaFoiEquipeDirigente: ed,
              termoAssinado: termo,
              termoAssinadoEm: termo ? (encontro?.data ?? data('2025-06-01')) : null,
            },
          });
          jovens.push({ id: ficha.id, sexo, vivenciouAntesDe: grupo.numero ?? 0, ativa, ed });
        }
      }

      // ---- Fichas de casais ----
      const casais: Casal[] = [];
      for (let i = 0; i < CASAIS; i++) {
        const nomeEle = nomeUnico('M');
        const nomeEla = nomeUnico('F');
        const ativa = !chance(0.04);
        const casal = await tx.fichaCasal.create({
          data: {
            paroquiaId,
            nomeEle,
            nomeEla,
            dataNascimentoEle: data(`${inteiro(1965, 1990)}-0${inteiro(1, 9)}-1${inteiro(0, 9)}`),
            dataNascimentoEla: data(`${inteiro(1967, 1992)}-0${inteiro(1, 9)}-1${inteiro(0, 9)}`),
            telefoneEle: telefone(),
            telefoneEla: telefone(),
            emailEle: chance(0.6) ? emailDe(nomeEle) : null,
            emailEla: chance(0.6) ? emailDe(nomeEla) : null,
            ...endereco(),
            temFilhosNoSegueMe: chance(0.2),
            situacao: ativa ? 'ATIVA' : 'INATIVA',
            motivoDesativacao: ativa ? null : 'Sem disponibilidade',
            jaFoiEquipeDirigente: i < 4,
          },
        });
        casais.push({ id: casal.id, ativa, ed: i < 4 });
      }

      // Histórico de quem serviu em cada equipe — R2 (repetição) e R3 (Grupo A) leem daqui.
      const serviuEm = new Map<string, Set<string>>();
      const marcarServico = (pessoaId: string, equipeId: string) => {
        if (!serviuEm.has(pessoaId)) serviuEm.set(pessoaId, new Set());
        serviuEm.get(pessoaId)!.add(equipeId);
      };

      const criarMontagem = async (
        e: { numero: number; data: Date; jovensVivenciando: number },
        finalizada: boolean,
      ) => {
        const criadaEm = somarDias(e.data, -80);
        const montagem = await tx.montagem.create({
          data: {
            paroquiaId,
            numeroEncontro: e.numero,
            data: e.data,
            padroeiro: 'São Carlo Acutis',
            diretorEspiritual: 'Pe. Francisco Bezerra',
            numeroJovensVivenciando: e.jovensVivenciando,
            status: finalizada ? 'FINALIZADA' : 'EM_ANDAMENTO',
            createdAt: finalizada ? criadaEm : new Date(),
          },
        });
        await tx.vagaMontagem.createMany({
          data: cargos.map((cargo) => ({
            montagemId: montagem.id,
            equipeId: cargo.equipeId,
            cargoId: cargo.id,
            quantidadeCasais: cargo.quantidadeDinamica
              ? Math.ceil(e.jovensVivenciando / 3)
              : cargo.quantidadeCasais,
            quantidadeRapazes: cargo.quantidadeRapazes,
            quantidadeMocas: cargo.quantidadeMocas,
          })),
        });
        const vagas = await tx.vagaMontagem.findMany({
          where: { montagemId: montagem.id },
          include: { cargo: true, equipe: true },
        });
        vagas.forEach((v) => vagasPorEquipe.set(v.equipe.slug, v.equipe.ordem));
        // coordenação primeiro, pra escolher coordenador antes de gastar a pessoa como equipista
        vagas.sort(
          (a, b) =>
            Number(b.cargo.ehCoordenacao) - Number(a.cargo.ehCoordenacao) ||
            a.equipe.ordem - b.equipe.ordem,
        );
        await tx.logAtividade.create({
          data: {
            montagemId: montagem.id,
            usuario: AUTOR_LOG,
            acao: 'CRIOU_MONTAGEM',
            detalhes: `Encontro nº ${e.numero}`,
            createdAt: finalizada ? criadaEm : new Date(),
          },
        });
        return { montagem, vagas };
      };

      // ---- Encontros I a III (finalizados, tudo ACEITO) ----
      for (const e of ENCONTROS) {
        const { montagem, vagas } = await criarMontagem(e, true);
        const usados = new Set<string>();
        const servidosNeste: [string, string][] = [];
        const alocacoes: Prisma.AlocacaoCreateManyInput[] = [];
        const jaVivenciou = jovens.filter((j) => j.vivenciouAntesDe < e.numero);

        const escolherJovem = (
          sexo: Sexo,
          equipeId: string,
          coordenacao: boolean,
          comando: boolean,
        ) => {
          const livres = embaralhar(
            jaVivenciou.filter((j) => j.sexo === sexo && !usados.has(j.id)),
          );
          if (comando) return livres.find((j) => j.ed) ?? livres[0];
          if (coordenacao) {
            return (
              livres.find((j) => serviuEm.get(j.id)?.has(equipeId)) ??
              livres.find((j) => j.ed) ??
              livres[0]
            );
          }
          return livres[0];
        };
        const escolherCasal = (equipeId: string, coordenacao: boolean, slug: string) => {
          const livres = embaralhar(casais.filter((c) => !usados.has(c.id)));
          if (slug === 'comando-geral') return livres.find((c) => c.ed) ?? livres[0];
          if (coordenacao && slug === 'visitacao') {
            return (
              livres.find((c) => serviuEm.get(c.id)?.has(equipeId)) ??
              livres.find((c) => c.ed) ??
              livres[0]
            );
          }
          return livres[0];
        };

        for (const vaga of vagas) {
          const coord = vaga.cargo.ehCoordenacao;
          const comando = vaga.equipe.slug === 'comando-geral';
          const base = {
            vagaMontagemId: vaga.id,
            status: StatusConvite.ACEITO,
            dataConvite: somarDias(e.data, -50),
            dataResposta: somarDias(e.data, -45),
          };
          for (let i = 0; i < vaga.quantidadeCasais; i++) {
            const casal = escolherCasal(vaga.equipeId, coord, vaga.equipe.slug);
            if (!casal) break;
            usados.add(casal.id);
            servidosNeste.push([casal.id, vaga.equipeId]);
            alocacoes.push({
              ...base,
              tipoPessoa: TipoPessoa.CASAL,
              fichaCasalId: casal.id,
              podeCoordenar: chance(coord ? 0.6 : 0.2) || null,
              podePalestrar: chance(coord ? 0.5 : 0.1) || null,
            });
          }
          for (const [sexo, qtd] of [
            [Sexo.RAPAZ, vaga.quantidadeRapazes],
            [Sexo.MOCA, vaga.quantidadeMocas],
          ] as const) {
            for (let i = 0; i < qtd; i++) {
              const jovem = escolherJovem(sexo, vaga.equipeId, coord, comando);
              if (!jovem) break;
              usados.add(jovem.id);
              servidosNeste.push([jovem.id, vaga.equipeId]);
              alocacoes.push({
                ...base,
                tipoPessoa: TipoPessoa.JOVEM,
                fichaId: jovem.id,
                podeCoordenar: chance(coord ? 0.6 : 0.2) || null,
                podePalestrar: chance(coord ? 0.4 : 0.05) || null,
              });
            }
          }
        }
        // só depois do encontro inteiro: quem serve no II não conta como histórico do próprio II
        servidosNeste.forEach(([pessoa, equipe]) => marcarServico(pessoa, equipe));

        await tx.alocacao.createMany({ data: alocacoes });
        await tx.logAtividade.create({
          data: {
            montagemId: montagem.id,
            usuario: AUTOR_LOG,
            acao: 'MUDOU_STATUS',
            detalhes: 'EM_ANDAMENTO -> FINALIZADA',
            createdAt: somarDias(e.data, 3),
          },
        });
        const totalVagas = vagas.reduce(
          (s, v) => s + v.quantidadeCasais + v.quantidadeRapazes + v.quantidadeMocas,
          0,
        );
        console.log(
          `Encontro ${e.numero}: ${alocacoes.length} de ${totalVagas} vagas preenchidas.`,
        );
      }

      // ---- Encontro IV (em montagem): 43 alocações ----
      const { montagem: iv, vagas: vagasIv } = await criarMontagem(ENCONTRO_IV, false);
      const usadosIv = new Set<string>();
      const jovensIv = jovens.filter((j) => j.ativa);
      const casaisIv = casais.filter((c) => c.ativa);
      // R5: a maioria vem de quem vivenciou o III
      const proximoJovem = (sexo: Sexo, opcoes: { ed?: boolean; equipeId?: string } = {}) => {
        let livres = embaralhar(jovensIv.filter((j) => j.sexo === sexo && !usadosIv.has(j.id)));
        if (opcoes.ed) livres = [...livres.filter((j) => j.ed), ...livres];
        else if (opcoes.equipeId) {
          livres = [...livres.filter((j) => serviuEm.get(j.id)?.has(opcoes.equipeId!)), ...livres];
        } else if (chance(0.7))
          livres = [...livres.filter((j) => j.vivenciouAntesDe === 3), ...livres];
        return livres[0];
      };
      const proximoCasal = (ed = false) => {
        const livres = embaralhar(casaisIv.filter((c) => !usadosIv.has(c.id)));
        return (ed && livres.find((c) => c.ed)) || livres[0];
      };
      // vaga + sexo (ou CASAL) -> quantas já ocupadas, pra não passar da quantidade da vaga
      const ocupadas = new Map<string, number>();
      const sexoDe = new Map(jovens.map((j) => [j.id, j.sexo]));
      const alocacoesIv: Prisma.AlocacaoCreateManyInput[] = [];
      const logsIv: Prisma.LogAtividadeCreateManyInput[] = [];
      let minuto = 0;
      const alocar = (
        vaga: (typeof vagasIv)[number],
        tipo: TipoPessoa,
        pessoaId: string,
        status: StatusConvite,
        motivoRecusa?: string,
      ) => {
        usadosIv.add(pessoaId);
        if (status !== StatusConvite.RECUSADO) {
          const chave = `${vaga.id}:${sexoDe.get(pessoaId) ?? 'CASAL'}`;
          ocupadas.set(chave, (ocupadas.get(chave) ?? 0) + 1);
        }
        const quando = somarDias(new Date(), -10 + (minuto++ % 9));
        alocacoesIv.push({
          vagaMontagemId: vaga.id,
          tipoPessoa: tipo,
          ...(tipo === TipoPessoa.JOVEM ? { fichaId: pessoaId } : { fichaCasalId: pessoaId }),
          status,
          motivoRecusa,
          dataConvite: status === StatusConvite.RASCUNHO ? null : quando,
          dataResposta:
            status === StatusConvite.ACEITO || status === StatusConvite.RECUSADO ? quando : null,
        });
        logsIv.push({
          montagemId: iv.id,
          usuario: AUTOR_LOG,
          acao: 'CRIOU_ALOCACAO',
          detalhes: `${vaga.equipe.nome} / ${vaga.cargo.nome}`,
          createdAt: quando,
        });
        if (status !== StatusConvite.RASCUNHO) {
          logsIv.push({
            montagemId: iv.id,
            usuario: AUTOR_LOG,
            acao: 'ATUALIZOU_ALOCACAO',
            detalhes: `status -> ${status}`,
            createdAt: quando,
          });
        }
      };
      const vagaIv = (slug: string, cargo: string) =>
        vagasIv.find((v) => v.equipe.slug === slug && v.cargo.nome === cargo)!;

      // Comando Geral e Eq. dos Círculos na frente (R4): Comando completo e aceito, Círculos quase lá.
      alocar(
        vagaIv('comando-geral', 'Comandantes Gerais'),
        TipoPessoa.CASAL,
        proximoCasal(true).id,
        StatusConvite.ACEITO,
      );
      alocar(
        vagaIv('comando-geral', 'Comandantes Jovens'),
        TipoPessoa.JOVEM,
        proximoJovem(Sexo.RAPAZ, { ed: true }).id,
        StatusConvite.ACEITO,
      );
      alocar(
        vagaIv('comando-geral', 'Comandantes Jovens'),
        TipoPessoa.JOVEM,
        proximoJovem(Sexo.MOCA, { ed: true }).id,
        StatusConvite.ACEITO,
      );
      alocar(
        vagaIv('circulos', 'Coordenação'),
        TipoPessoa.CASAL,
        proximoCasal().id,
        StatusConvite.ACEITO,
      );
      const circulos = vagaIv('circulos', 'Componentes');
      const statusCirculos = [
        StatusConvite.ACEITO,
        StatusConvite.ACEITO,
        StatusConvite.ACEITO,
        StatusConvite.ACEITO,
        StatusConvite.ACEITO,
        StatusConvite.ACEITO,
        StatusConvite.ACEITO,
        StatusConvite.ACEITO,
        StatusConvite.CONVIDADO,
        StatusConvite.CONVIDADO,
        StatusConvite.CONVIDADO,
      ];
      statusCirculos.forEach((status, i) => {
        const tipo = i % 3 === 0 ? TipoPessoa.CASAL : TipoPessoa.JOVEM;
        const id =
          tipo === TipoPessoa.CASAL
            ? proximoCasal().id
            : proximoJovem(i % 2 ? Sexo.RAPAZ : Sexo.MOCA).id;
        alocar(circulos, tipo, id, status);
      });
      // R1: uma recusa nos Círculos, pra badge "Recusou este encontro" aparecer
      alocar(
        circulos,
        TipoPessoa.JOVEM,
        proximoJovem(Sexo.MOCA).id,
        StatusConvite.RECUSADO,
        'Vai viajar no fim de semana do encontro',
      );

      // O resto: rascunhos espalhados pelas outras equipes, sorteados.
      const demais = embaralhar(
        vagasIv.filter((v) => !['comando-geral', 'circulos'].includes(v.equipe.slug)),
      );
      let tentativas = 0;
      while (alocacoesIv.length < ALOCACOES_IV && tentativas++ < 1000) {
        const vaga = sortear(demais);
        const opcoes: [TipoPessoa, Sexo | null, number][] = [
          [TipoPessoa.CASAL, null, vaga.quantidadeCasais],
          [TipoPessoa.JOVEM, Sexo.RAPAZ, vaga.quantidadeRapazes],
          [TipoPessoa.JOVEM, Sexo.MOCA, vaga.quantidadeMocas],
        ];
        const [tipo, sexo, qtd] = sortear(opcoes.filter(([, , q]) => q > 0));
        if ((ocupadas.get(`${vaga.id}:${sexo ?? 'CASAL'}`) ?? 0) >= qtd) continue;
        const pessoa =
          tipo === TipoPessoa.CASAL
            ? proximoCasal()
            : proximoJovem(sexo!, vaga.cargo.ehCoordenacao ? { equipeId: vaga.equipeId } : {});
        if (!pessoa) continue;
        alocar(
          vaga,
          tipo,
          pessoa.id,
          chance(0.85) ? StatusConvite.RASCUNHO : StatusConvite.CONVIDADO,
        );
      }

      await tx.alocacao.createMany({ data: alocacoesIv });
      await tx.logAtividade.createMany({ data: logsIv });
      console.log(`Encontro 4 (em montagem): ${alocacoesIv.length} alocações.`);
      console.log(
        `Fichas: ${jovens.length} jovens (${JOVENS_DE_FORA} vivenciaram na PSCJ) e ${casais.length} casais — nenhum nome repetido (${nomesUsados.size} com pais e mães).`,
      );
    },
    { timeout: 300_000, maxWait: 20_000 },
  );

  console.log(`Paróquia de teste pronta: "${PAROQUIA_NOME}" — login "${login}".`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
