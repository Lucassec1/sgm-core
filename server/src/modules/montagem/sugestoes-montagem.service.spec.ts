import { BadRequestException, NotFoundException } from '@nestjs/common';
import { StatusConvite } from '@prisma/client';
import { SugestoesMontagemService } from './sugestoes-montagem.service';
import { PrismaService } from '../../prisma/prisma.service';

// Testes unitários das regras R3 (filtro de fichas ativas na sugestão de coordenadores) e R5
// (prioridade de convite, com as badges de R1/R2) na SugestoesMontagemService. PrismaService é
// totalmente mockado.

const PAROQUIA_ID = 'paroquia-1';
const OUTRA_PAROQUIA_ID = 'paroquia-2';
const MONTAGEM_ID = 'montagem-1';

function criarPrismaMock() {
  const mock: Record<string, unknown> = {
    implantacao: { findFirst: jest.fn().mockResolvedValue(null) },
    liberacaoFicha: { findMany: jest.fn().mockResolvedValue([]) },
    montagem: {
      findFirst: jest.fn(),
      create: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
    },
    cargo: { findMany: jest.fn() },
    vagaMontagem: { createMany: jest.fn(), update: jest.fn(), findMany: jest.fn() },
    ficha: { findMany: jest.fn() },
    fichaCasal: { findMany: jest.fn() },
    equipe: { findUnique: jest.fn() },
    alocacao: { findMany: jest.fn(), count: jest.fn() },
    servicoExterno: { findMany: jest.fn().mockResolvedValue([]) },
    logAtividade: { findMany: jest.fn(), findFirst: jest.fn() },
    observacaoMontagem: { findMany: jest.fn() },
  };
  // Passthrough: roda o callback com o próprio mock no lugar do client transacional.
  mock.$transaction = jest.fn((arg: unknown) =>
    typeof arg === 'function'
      ? (arg as (tx: unknown) => unknown)(mock)
      : Promise.all(arg as unknown[]),
  );
  return mock as Record<string, any>;
}
describe('SugestoesMontagemService', () => {
  let prisma: ReturnType<typeof criarPrismaMock>;
  let service: SugestoesMontagemService;

  beforeEach(() => {
    prisma = criarPrismaMock();
    service = new SugestoesMontagemService(prisma as unknown as PrismaService);
    // padrão: ninguém recusou e ninguém serviu antes (sobrescrito por teste quando precisar)
    prisma.alocacao.findMany.mockResolvedValue([]);
  });

  describe('candidatosJovens — R5', () => {
    it('quem vivenciou em outra paróquia conta como anterior ao I (o número dela não se mistura)', async () => {
      prisma.montagem.findUnique.mockResolvedValue({
        id: MONTAGEM_ID,
        paroquiaId: PAROQUIA_ID,
        numeroEncontro: 7,
        vagas: [],
      });
      prisma.ficha.findMany.mockResolvedValue([
        { id: 'f-pscj-xvi', numeroEncontro: 16, paroquiaVivencia: 'PSCJ' },
        { id: 'f-encontro-6', numeroEncontro: 6, paroquiaVivencia: null },
        { id: 'f-encontro-3', numeroEncontro: 3, paroquiaVivencia: null },
      ]);

      const candidatos = await service.candidatosJovens(MONTAGEM_ID, PAROQUIA_ID);

      expect(candidatos.map((c) => c.id)).toEqual(['f-encontro-6', 'f-encontro-3', 'f-pscj-xvi']);
    });

    it('ficha sem número do encontro conta como anterior ao I (fim da fila)', async () => {
      prisma.montagem.findUnique.mockResolvedValue({
        id: MONTAGEM_ID,
        paroquiaId: PAROQUIA_ID,
        numeroEncontro: 6,
        vagas: [],
      });
      prisma.ficha.findMany.mockResolvedValue([
        { id: 'f-encontro-5', numeroEncontro: 5 },
        { id: 'f-sem-encontro', numeroEncontro: null },
        { id: 'f-encontro-3', numeroEncontro: 3 },
      ]);

      const candidatos = await service.candidatosJovens(MONTAGEM_ID, PAROQUIA_ID);

      expect(candidatos.map((c) => c.id)).toEqual([
        'f-encontro-5',
        'f-encontro-3',
        'f-sem-encontro',
      ]);
    });

    it('no I encontro, ficha sem número tem a prioridade de anterior', async () => {
      prisma.montagem.findUnique.mockResolvedValue({
        id: MONTAGEM_ID,
        paroquiaId: PAROQUIA_ID,
        numeroEncontro: 1,
        vagas: [],
      });
      prisma.ficha.findMany.mockResolvedValue([
        { id: 'f-encontro-9', numeroEncontro: 9 },
        { id: 'f-sem-encontro', numeroEncontro: null },
      ]);

      const candidatos = await service.candidatosJovens(MONTAGEM_ID, PAROQUIA_ID);

      expect(candidatos.map((c) => c.id)).toEqual(['f-sem-encontro', 'f-encontro-9']);
    });

    it('prioriza o encontro imediatamente anterior e ordena os demais de forma decrescente', async () => {
      prisma.montagem.findUnique.mockResolvedValue({
        id: MONTAGEM_ID,
        paroquiaId: PAROQUIA_ID,
        numeroEncontro: 7,
        vagas: [],
      });
      prisma.alocacao.findMany.mockResolvedValue([]);
      prisma.ficha.findMany.mockResolvedValue([
        { id: 'f-encontro-4', numeroEncontro: 4 },
        { id: 'f-encontro-6', numeroEncontro: 6 },
        { id: 'f-encontro-5-a', numeroEncontro: 5 },
        { id: 'f-encontro-5-b', numeroEncontro: 5 },
      ]);

      const candidatos = await service.candidatosJovens(MONTAGEM_ID, PAROQUIA_ID);
      // montagem.numeroEncontro = 7 -> encontro imediatamente anterior = 6
      expect(candidatos.map((f) => f.id)).toEqual([
        'f-encontro-6',
        'f-encontro-5-a',
        'f-encontro-5-b',
        'f-encontro-4',
      ]);
    });

    it('R1 avisa, não bloqueia: quem recusou/desistiu vem no fim, marcado', async () => {
      prisma.montagem.findUnique.mockResolvedValue({
        id: MONTAGEM_ID,
        paroquiaId: PAROQUIA_ID,
        numeroEncontro: 7,
        vagas: [],
      });
      prisma.alocacao.findMany.mockResolvedValue([{ fichaId: 'f-recusou' }]);
      prisma.ficha.findMany.mockResolvedValue([
        { id: 'f-recusou', numeroEncontro: 6 },
        { id: 'f-ok', numeroEncontro: 5 },
      ]);

      const candidatos = await service.candidatosJovens(MONTAGEM_ID, PAROQUIA_ID);

      expect(candidatos.map((f) => [f.id, f.recusouNesteEncontro])).toEqual([
        ['f-ok', false],
        ['f-recusou', true],
      ]);
    });

    it('sem vagaMontagemId, não filtra por sexo', async () => {
      prisma.montagem.findUnique.mockResolvedValue({
        id: MONTAGEM_ID,
        paroquiaId: PAROQUIA_ID,
        numeroEncontro: 7,
        vagas: [],
      });
      prisma.alocacao.findMany.mockResolvedValue([]);
      prisma.ficha.findMany.mockResolvedValue([]);

      await service.candidatosJovens(MONTAGEM_ID, PAROQUIA_ID);

      expect(prisma.ficha.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.not.objectContaining({ sexo: expect.anything() }),
        }),
      );
    });

    it('com vagaMontagemId de vaga só de rapazes, filtra sexo RAPAZ', async () => {
      prisma.montagem.findUnique.mockResolvedValue({
        id: MONTAGEM_ID,
        paroquiaId: PAROQUIA_ID,
        numeroEncontro: 7,
        vagas: [{ id: 'vaga-1', quantidadeRapazes: 2, quantidadeMocas: 0 }],
      });
      prisma.alocacao.findMany.mockResolvedValue([]);
      prisma.ficha.findMany.mockResolvedValue([]);

      await service.candidatosJovens(MONTAGEM_ID, PAROQUIA_ID, 'vaga-1');

      expect(prisma.ficha.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: expect.objectContaining({ sexo: { in: ['RAPAZ'] } }) }),
      );
    });

    it('com vagaMontagemId de vaga só de moças, filtra sexo MOCA', async () => {
      prisma.montagem.findUnique.mockResolvedValue({
        id: MONTAGEM_ID,
        paroquiaId: PAROQUIA_ID,
        numeroEncontro: 7,
        vagas: [{ id: 'vaga-1', quantidadeRapazes: 0, quantidadeMocas: 3 }],
      });
      prisma.alocacao.findMany.mockResolvedValue([]);
      prisma.ficha.findMany.mockResolvedValue([]);

      await service.candidatosJovens(MONTAGEM_ID, PAROQUIA_ID, 'vaga-1');

      expect(prisma.ficha.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: expect.objectContaining({ sexo: { in: ['MOCA'] } }) }),
      );
    });

    it('vaga de anexo com jovens sem sexo definido não filtra por sexo', async () => {
      prisma.montagem.findUnique.mockResolvedValue({
        id: MONTAGEM_ID,
        paroquiaId: PAROQUIA_ID,
        numeroEncontro: 1,
        vagas: [
          {
            id: 'vaga-j',
            equipeId: 'e1',
            quantidadeRapazes: 0,
            quantidadeMocas: 0,
            quantidadeJovens: 5,
          },
        ],
      });
      prisma.ficha.findMany.mockResolvedValue([]);

      await service.candidatosJovens(MONTAGEM_ID, PAROQUIA_ID, 'vaga-j');

      expect(prisma.ficha.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.not.objectContaining({ sexo: expect.anything() }),
        }),
      );
    });

    it('rejeita vagaMontagemId que não pertence à montagem', async () => {
      prisma.montagem.findUnique.mockResolvedValue({
        id: MONTAGEM_ID,
        paroquiaId: PAROQUIA_ID,
        numeroEncontro: 7,
        vagas: [],
      });

      await expect(
        service.candidatosJovens(MONTAGEM_ID, PAROQUIA_ID, 'vaga-inexistente'),
      ).rejects.toThrow(BadRequestException);
      expect(prisma.ficha.findMany).not.toHaveBeenCalled();
    });
  });

  describe('candidatos — implantação (madrinha e afilhada)', () => {
    const montagemAnexo = {
      id: MONTAGEM_ID,
      paroquiaId: 'afilhada',
      implantacaoId: 'i1',
      numeroEncontro: 1,
      vagas: [],
    };
    const vinculo = {
      id: 'i1',
      madrinhaId: 'madrinha',
      afilhadaId: 'afilhada',
      fase: 'IMPLANTACAO',
    };

    it('encontro de anexo: busca nas duas paróquias e marca a origem de cada candidato', async () => {
      prisma.montagem.findUnique.mockResolvedValue(montagemAnexo);
      prisma.implantacao.findFirst.mockResolvedValue(vinculo);
      prisma.ficha.findMany.mockResolvedValue([
        {
          id: 'f-m',
          numeroEncontro: 20,
          paroquiaId: 'madrinha',
          paroquia: { id: 'madrinha', nome: 'Paróquia Y' },
          sementeiraDe: null,
        },
      ]);
      prisma.fichaCasal.findMany.mockResolvedValue([
        { id: 'c-a', paroquiaId: 'afilhada', paroquia: { id: 'afilhada', nome: 'Paróquia X' } },
      ]);

      const jovens = await service.candidatosJovens(MONTAGEM_ID, 'afilhada');
      const casais = await service.candidatosCasais(MONTAGEM_ID, 'afilhada');

      expect(prisma.ficha.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            OR: [{ paroquiaId: { in: ['afilhada', 'madrinha'] } }],
            situacao: 'ATIVA',
          }),
        }),
      );
      expect(jovens[0].paroquiaOrigem).toEqual({ id: 'madrinha', nome: 'Paróquia Y' });
      expect(jovens[0]).not.toHaveProperty('paroquia');
      expect(casais[0].paroquiaOrigem).toEqual({ id: 'afilhada', nome: 'Paróquia X' });
    });

    it('candidato da outra paróquia sai só com os dados de prévia (R7)', async () => {
      prisma.montagem.findUnique.mockResolvedValue(montagemAnexo);
      prisma.implantacao.findFirst.mockResolvedValue(vinculo);
      prisma.ficha.findMany.mockResolvedValue([
        {
          ...{
            id: 'f-m',
            paroquiaId: 'madrinha',
            nomeCompleto: 'Bia Madrinha',
            sexo: 'MOCA',
            fotoUrl: null,
            numeroEncontro: 20,
            corCirculo: 'AZUL',
            situacao: 'ATIVA',
            jaFoiEquipeDirigente: false,
            telefone: '88999990000',
            religiao: 'Católica',
            nomeMae: 'Maria',
          },
          paroquia: { id: 'madrinha', nome: 'Paróquia Y' },
          sementeiraDe: null,
        },
      ]);

      const [c] = await service.candidatosJovens(MONTAGEM_ID, 'afilhada');

      expect(c).toMatchObject({ id: 'f-m', nomeCompleto: 'Bia Madrinha', vezesNaEquipe: 0 });
      expect(c.paroquiaOrigem).toEqual({ id: 'madrinha', nome: 'Paróquia Y' });
      expect(c).not.toHaveProperty('telefone');
      expect(c).not.toHaveProperty('religiao');
      expect(c).not.toHaveProperty('nomeMae');
    });

    it('coordenadores sugeridos no encontro de anexo incluem as fichas da madrinha', async () => {
      prisma.montagem.findUnique.mockResolvedValue(montagemAnexo);
      prisma.implantacao.findFirst.mockResolvedValue(vinculo);
      prisma.equipe.findUnique.mockResolvedValue({ id: 'animacao', slug: 'animacao' });
      prisma.ficha.findMany.mockResolvedValue([]);
      prisma.fichaCasal.findMany.mockResolvedValue([]);

      await service.coordenadoresSugeridos(MONTAGEM_ID, 'animacao', 'afilhada');

      expect(prisma.ficha.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            OR: [{ paroquiaId: { in: ['afilhada', 'madrinha'] } }],
          }),
        }),
      );
    });

    it('coordenadores: casal da madrinha mantém os nomes (prévia de casal, não de jovem)', async () => {
      prisma.montagem.findUnique.mockResolvedValue(montagemAnexo);
      prisma.implantacao.findFirst.mockResolvedValue(vinculo);
      prisma.equipe.findUnique.mockResolvedValue({ id: 'animacao', slug: 'animacao' });
      prisma.ficha.findMany.mockResolvedValue([]);
      prisma.fichaCasal.findMany.mockImplementation(async (args: any) =>
        args.select
          ? []
          : [
              {
                id: 'c-m',
                paroquiaId: 'madrinha',
                nomeEle: 'João',
                nomeEla: 'Maria',
                telefoneEle: '88999990000',
                jaFoiEquipeDirigente: false,
                alocacoes: [],
              },
            ],
      );

      const r = await service.coordenadoresSugeridos(MONTAGEM_ID, 'animacao', 'afilhada');

      const [casal] = r.outros.fichasCasais;
      expect(casal).toMatchObject({ nomeEle: 'João', nomeEla: 'Maria' });
      expect(casal).not.toHaveProperty('telefoneEle');
    });

    it('R5: quem vivenciou como sementeira conta como anterior ao I encontro', async () => {
      prisma.montagem.findUnique.mockResolvedValue(montagemAnexo);
      prisma.implantacao.findFirst.mockResolvedValue(vinculo);
      prisma.ficha.findMany.mockResolvedValue([
        {
          id: 'f-madrinha',
          numeroEncontro: 20,
          paroquiaId: 'madrinha',
          paroquia: null,
          sementeiraDe: null,
        },
        {
          id: 'f-sementeira',
          numeroEncontro: 16,
          paroquiaId: 'afilhada',
          paroquia: null,
          sementeiraDe: { afilhadaId: 'afilhada' },
        },
      ]);

      const jovens = await service.candidatosJovens(MONTAGEM_ID, 'afilhada');

      expect(jovens.map((j) => j.id)).toEqual(['f-sementeira', 'f-madrinha']);
    });
  });

  describe('candidatos — badges de R1/R2 na busca', () => {
    const montagemComVaga = {
      id: MONTAGEM_ID,
      paroquiaId: PAROQUIA_ID,
      numeroEncontro: 7,
      vagas: [{ id: 'vaga-1', equipeId: 'equipe-1', quantidadeRapazes: 1, quantidadeMocas: 1 }],
    };

    it('jovens: com a vaga informada, conta quantas vezes cada um já serviu na equipe dela', async () => {
      prisma.montagem.findUnique.mockResolvedValue(montagemComVaga);
      prisma.alocacao.findMany.mockImplementation(async (args: any) =>
        args.where.status === StatusConvite.ACEITO
          ? [{ fichaId: 'f-veterano' }, { fichaId: 'f-veterano' }, { fichaId: 'f-veterano' }]
          : [],
      );
      prisma.ficha.findMany.mockResolvedValue([
        { id: 'f-veterano', numeroEncontro: 6 },
        { id: 'f-novo', numeroEncontro: 6 },
      ]);

      const candidatos = await service.candidatosJovens(MONTAGEM_ID, PAROQUIA_ID, 'vaga-1');

      expect(candidatos.map((c) => [c.id, c.vezesNaEquipe])).toEqual([
        ['f-veterano', 3],
        ['f-novo', 0],
      ]);
      // conta só serviço aceito nessa equipe, fora desta montagem
      expect(prisma.alocacao.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            status: StatusConvite.ACEITO,
            vagaMontagem: { equipeId: 'equipe-1', montagemId: { not: MONTAGEM_ID } },
          }),
        }),
      );
    });

    it('casais: só da paróquia, ativos, com recusa e vezes na equipe; recusados no fim', async () => {
      prisma.montagem.findUnique.mockResolvedValue(montagemComVaga);
      prisma.alocacao.findMany.mockImplementation(async (args: any) =>
        args.where.status === StatusConvite.ACEITO
          ? [{ fichaCasalId: 'c-visitacao' }]
          : [{ fichaCasalId: 'c-recusou' }],
      );
      prisma.fichaCasal.findMany.mockResolvedValue([
        { id: 'c-recusou', nomeEle: 'A' },
        { id: 'c-visitacao', nomeEle: 'B' },
      ]);

      const casais = await service.candidatosCasais(MONTAGEM_ID, PAROQUIA_ID, 'vaga-1');

      expect(prisma.fichaCasal.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: { paroquiaId: PAROQUIA_ID, situacao: 'ATIVA' } }),
      );
      expect(casais.map((c) => [c.id, c.recusouNesteEncontro, c.vezesNaEquipe])).toEqual([
        ['c-visitacao', false, 1],
        ['c-recusou', true, 0],
      ]);
    });

    it('casais: R7 — montagem de outra paróquia dá NotFound', async () => {
      prisma.montagem.findUnique.mockResolvedValue({
        ...montagemComVaga,
        paroquiaId: OUTRA_PAROQUIA_ID,
      });
      await expect(service.candidatosCasais(MONTAGEM_ID, PAROQUIA_ID)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('coordenadoresSugeridos — filtro de fichas ATIVA', () => {
    it('só busca fichas/casais com situacao ATIVA em todos os grupos', async () => {
      prisma.montagem.findUnique.mockResolvedValue({
        id: MONTAGEM_ID,
        paroquiaId: PAROQUIA_ID,
        vagas: [],
      });
      prisma.equipe.findUnique.mockResolvedValue({ id: 'equipe-1', slug: 'animacao' });
      prisma.ficha.findMany.mockResolvedValue([]);
      prisma.fichaCasal.findMany.mockResolvedValue([]);

      await service.coordenadoresSugeridos(MONTAGEM_ID, 'equipe-1', PAROQUIA_ID);

      for (const call of prisma.ficha.findMany.mock.calls) {
        expect(call[0].where.situacao).toBe('ATIVA');
      }
      for (const call of prisma.fichaCasal.findMany.mock.calls) {
        expect(call[0].where.situacao).toBe('ATIVA');
      }
    });

    it('não busca fichas do Comando Geral quando essa equipe não existe no cadastro', async () => {
      prisma.montagem.findUnique.mockResolvedValue({
        id: MONTAGEM_ID,
        paroquiaId: PAROQUIA_ID,
        vagas: [],
      });
      prisma.equipe.findUnique
        .mockResolvedValueOnce({ id: 'equipe-1', slug: 'animacao' })
        .mockResolvedValueOnce(null); // busca por slug 'comando-geral' não encontra
      prisma.ficha.findMany.mockResolvedValue([]);
      prisma.fichaCasal.findMany.mockResolvedValue([]);

      const resultado = await service.coordenadoresSugeridos(MONTAGEM_ID, 'equipe-1', PAROQUIA_ID);

      // 2 chamadas de ficha.findMany (grupoA + dirigentes), não 3 (sem comando geral)
      expect(prisma.ficha.findMany).toHaveBeenCalledTimes(2);
      expect(resultado.grupoB.fichas).toEqual([]);
    });
  });

  describe('coordenadoresSugeridos', () => {
    it('lança NotFoundException quando a equipe não existe', async () => {
      prisma.montagem.findUnique.mockResolvedValue({
        id: MONTAGEM_ID,
        paroquiaId: PAROQUIA_ID,
        vagas: [],
      });
      prisma.equipe.findUnique.mockResolvedValue(null);

      await expect(
        service.coordenadoresSugeridos(MONTAGEM_ID, 'equipe-inexistente', PAROQUIA_ID),
      ).rejects.toThrow(NotFoundException);
    });

    // Banco fake: fichas da paróquia, cada uma com as equipes em que serviu (aceito) e onde foi
    // avaliada como "pode coordenar". O findMany responde conforme o `where` da Service.
    function mockFichas(
      fichas: {
        id: string;
        jaFoiEquipeDirigente?: boolean;
        serviuEm?: string[];
        serviuForaEm?: string[];
        avaliadaEm?: string[];
      }[],
    ) {
      prisma.ficha.findMany.mockImplementation(async (args: any) => {
        // Filtro de histórico: serviu (aceito) no sistema OU serviu em outra paróquia.
        const ou = args.where.AND?.[0]?.OR;
        const equipeDoFiltro = ou?.[0]?.alocacoes?.some?.vagaMontagem?.equipeId;
        const equipeExterna = ou?.[1]?.servicosExternos?.some?.equipeId;
        const lista = equipeDoFiltro
          ? fichas.filter(
              (f) =>
                f.serviuEm?.includes(equipeDoFiltro) || f.serviuForaEm?.includes(equipeExterna),
            )
          : fichas;
        return lista.map((f) =>
          args.select
            ? { id: f.id }
            : {
                id: f.id,
                nomeCompleto: f.id,
                jaFoiEquipeDirigente: !!f.jaFoiEquipeDirigente,
                alocacoes: (f.avaliadaEm ?? []).includes('equipe-1') ? [{ id: 'aval' }] : [],
              },
        );
      });
      prisma.fichaCasal.findMany.mockResolvedValue([]);
    }

    beforeEach(() => {
      prisma.montagem.findUnique.mockResolvedValue({
        id: MONTAGEM_ID,
        paroquiaId: PAROQUIA_ID,
        vagas: [],
      });
      prisma.equipe.findUnique.mockImplementation(async (args: any) =>
        args.where.slug === 'comando-geral'
          ? { id: 'equipe-comando-geral', slug: 'comando-geral' }
          : { id: 'equipe-1', slug: 'animacao' },
      );
    });

    it('R7 — toda busca de ficha/casal filtra pela paróquia da montagem', async () => {
      mockFichas([]);

      await service.coordenadoresSugeridos(MONTAGEM_ID, 'equipe-1', PAROQUIA_ID);

      expect(prisma.ficha.findMany).toHaveBeenCalled();
      for (const [args] of [
        ...prisma.ficha.findMany.mock.calls,
        ...prisma.fichaCasal.findMany.mock.calls,
      ]) {
        expect(args.where.paroquiaId).toBe(PAROQUIA_ID);
      }
    });

    it('informa quantas vezes cada pessoa já serviu na equipe (badge de R2)', async () => {
      mockFichas([{ id: 'serviu', serviuEm: ['equipe-1'] }, { id: 'nunca' }]);
      prisma.alocacao.findMany.mockImplementation(async (args: any) =>
        args.select?.fichaId ? [{ fichaId: 'serviu' }, { fichaId: 'serviu' }] : [],
      );

      const r = await service.coordenadoresSugeridos(MONTAGEM_ID, 'equipe-1', PAROQUIA_ID);

      expect(r.grupoA.fichas[0]).toMatchObject({ id: 'serviu', vezesNaEquipe: 2 });
      expect(r.outros.fichas[0]).toMatchObject({ id: 'nunca', vezesNaEquipe: 0 });
    });

    it('serviço em outra paróquia na equipe entra no Grupo A; no Comando Geral, no Grupo B', async () => {
      mockFichas([
        { id: 'serviu-fora', serviuForaEm: ['equipe-1'] },
        { id: 'comando-fora', serviuForaEm: ['equipe-comando-geral'] },
        { id: 'nunca' },
      ]);

      const r = await service.coordenadoresSugeridos(MONTAGEM_ID, 'equipe-1', PAROQUIA_ID);

      expect(r.grupoA.fichas.map((f) => f.id)).toEqual(['serviu-fora']);
      expect(r.grupoB.fichas.map((f) => f.id)).toEqual(['comando-fora']);
      expect(r.outros.fichas.map((f) => f.id)).toEqual(['nunca']);
    });

    it('vezes na equipe somam o serviço em outra paróquia (badge de R2)', async () => {
      mockFichas([{ id: 'serviu-fora', serviuForaEm: ['equipe-1'] }]);
      prisma.alocacao.findMany.mockResolvedValue([]);
      prisma.servicoExterno.findMany.mockImplementation(async (args: any) =>
        args.where.equipeId === 'equipe-1'
          ? [{ fichaId: 'serviu-fora' }, { fichaId: 'serviu-fora' }]
          : [],
      );

      const r = await service.coordenadoresSugeridos(MONTAGEM_ID, 'equipe-1', PAROQUIA_ID);

      expect(r.grupoA.fichas[0]).toMatchObject({ id: 'serviu-fora', vezesNaEquipe: 2 });
    });

    it('separa Grupo A, Grupo B e outros — e avaliados "pode coordenar" vêm primeiro no A', async () => {
      mockFichas([
        { id: 'serviu', serviuEm: ['equipe-1'] },
        { id: 'serviu-e-avaliada', serviuEm: ['equipe-1'], avaliadaEm: ['equipe-1'] },
        { id: 'dirigente', jaFoiEquipeDirigente: true },
        { id: 'comando-geral', serviuEm: ['equipe-comando-geral'] },
        { id: 'dirigente-e-serviu', jaFoiEquipeDirigente: true, serviuEm: ['equipe-1'] },
        { id: 'nunca-serviu' },
      ]);

      const r = await service.coordenadoresSugeridos(MONTAGEM_ID, 'equipe-1', PAROQUIA_ID);

      expect(r.grupoA.fichas.map((f) => [f.id, f.avaliadoPodeCoordenar])).toEqual([
        ['serviu-e-avaliada', true],
        ['serviu', false],
        ['dirigente-e-serviu', false],
      ]);
      expect(r.grupoB.fichas.map((f) => f.id)).toEqual(['dirigente', 'comando-geral']);
      expect(r.outros.fichas.map((f) => f.id)).toEqual(['nunca-serviu']);
    });
  });
});
