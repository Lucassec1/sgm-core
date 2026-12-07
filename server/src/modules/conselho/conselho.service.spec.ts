import { BadRequestException, NotFoundException } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { ConselhoService } from './conselho.service';
import { CreateObservacaoDto } from './dto/create-observacao.dto';
import { PrismaService } from '../../prisma/prisma.service';
import { LogAtividadeService } from '../montagem/log-atividade.service';
import { QuadrantesService } from '../montagem/quadrantes.service';

const MONTAGEM_ID = 'montagem-1';
const EQUIPE = { id: 'eq-1', nome: 'Eq. de Canto', slug: 'canto' };

function criarPrismaMock() {
  return {
    montagem: {
      findMany: jest.fn().mockResolvedValue([]),
      count: jest.fn().mockResolvedValue(0),
      findUnique: jest.fn(),
    },
    observacaoMontagem: {
      findMany: jest.fn().mockResolvedValue([]),
      findUnique: jest.fn(),
      create: jest.fn().mockResolvedValue({ id: 'o-nova' }),
      deleteMany: jest.fn().mockResolvedValue({ count: 1 }),
    },
    equipe: { findUnique: jest.fn() },
    paroquia: { findMany: jest.fn().mockResolvedValue([]) },
    usuario: { findUnique: jest.fn().mockResolvedValue({ nome: 'Fulana' }) },
  };
}

describe('ConselhoService', () => {
  let prisma: ReturnType<typeof criarPrismaMock>;
  let logAtividade: { registrar: jest.Mock };
  let quadrantes: { listar: jest.Mock; paraDownload: jest.Mock };
  let service: ConselhoService;

  beforeEach(() => {
    prisma = criarPrismaMock();
    logAtividade = { registrar: jest.fn() };
    quadrantes = { listar: jest.fn().mockResolvedValue([]), paraDownload: jest.fn() };
    service = new ConselhoService(
      prisma as unknown as PrismaService,
      logAtividade as unknown as LogAtividadeService,
      quadrantes as unknown as QuadrantesService,
    );
  });

  describe('obterMontagem', () => {
    it('lança NotFoundException se a montagem não existir', async () => {
      prisma.montagem.findUnique.mockResolvedValue(null);
      await expect(service.obterMontagem(MONTAGEM_ID)).rejects.toThrow(NotFoundException);
    });

    it('devolve a montagem de qualquer paróquia, sem checagem de posse', async () => {
      const montagem = { id: MONTAGEM_ID, paroquiaId: 'p-qualquer' };
      prisma.montagem.findUnique.mockResolvedValue(montagem);
      await expect(service.obterMontagem(MONTAGEM_ID)).resolves.toEqual(montagem);
    });
  });

  describe('listarMontagens', () => {
    it('lista sem filtro de paroquiaId quando não informado', async () => {
      await service.listarMontagens({});
      expect(prisma.montagem.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: {} }));
    });

    it('filtra por paroquiaId quando informado', async () => {
      await service.listarMontagens({ paroquiaId: 'p1' });
      expect(prisma.montagem.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: { paroquiaId: 'p1' } }),
      );
    });
  });

  describe('listarObservacoes', () => {
    it('lista as observações da montagem, mais recentes primeiro', async () => {
      prisma.montagem.findUnique.mockResolvedValue({ id: MONTAGEM_ID });

      await service.listarObservacoes(MONTAGEM_ID, 'u1');

      expect(prisma.observacaoMontagem.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { montagemId: MONTAGEM_ID },
          orderBy: { createdAt: 'desc' },
        }),
      );
    });

    it('marca minha=true só nas observações do usuário logado', async () => {
      prisma.montagem.findUnique.mockResolvedValue({ id: MONTAGEM_ID });
      prisma.observacaoMontagem.findMany.mockResolvedValue([
        { id: 'o1', usuarioId: 'u1', texto: 'a' },
        { id: 'o2', usuarioId: 'u2', texto: 'b' },
      ]);

      const observacoes = await service.listarObservacoes(MONTAGEM_ID, 'u1');

      expect(observacoes).toEqual([
        expect.objectContaining({ id: 'o1', minha: true }),
        expect.objectContaining({ id: 'o2', minha: false }),
      ]);
    });

    it('lança NotFoundException se a montagem não existir', async () => {
      prisma.montagem.findUnique.mockResolvedValue(null);
      await expect(service.listarObservacoes(MONTAGEM_ID, 'u1')).rejects.toThrow(NotFoundException);
      expect(prisma.observacaoMontagem.findMany).not.toHaveBeenCalled();
    });
  });

  describe('criarObservacao', () => {
    beforeEach(() => prisma.montagem.findUnique.mockResolvedValue({ id: MONTAGEM_ID }));

    it('grava equipeId quando informado e registra CRIOU_OBSERVACAO com o nome da equipe', async () => {
      prisma.equipe.findUnique.mockResolvedValue(EQUIPE);

      await service.criarObservacao(MONTAGEM_ID, 'u1', { texto: 'Rever', equipeId: 'eq-1' });

      expect(prisma.observacaoMontagem.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: { montagemId: MONTAGEM_ID, usuarioId: 'u1', texto: 'Rever', equipeId: 'eq-1' },
        }),
      );
      expect(logAtividade.registrar).toHaveBeenCalledWith(
        MONTAGEM_ID,
        'Fulana',
        'CRIOU_OBSERVACAO',
        'Eq. de Canto',
      );
    });

    it('sem equipeId grava null e o log diz "Montagem"', async () => {
      await service.criarObservacao(MONTAGEM_ID, 'u1', { texto: 'Geral' });

      expect(prisma.observacaoMontagem.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: { montagemId: MONTAGEM_ID, usuarioId: 'u1', texto: 'Geral', equipeId: null },
        }),
      );
      expect(logAtividade.registrar).toHaveBeenCalledWith(
        MONTAGEM_ID,
        'Fulana',
        'CRIOU_OBSERVACAO',
        'Montagem',
      );
    });

    it('equipe inexistente → BadRequestException, sem gravar', async () => {
      prisma.equipe.findUnique.mockResolvedValue(null);
      await expect(
        service.criarObservacao(MONTAGEM_ID, 'u1', { texto: 'x', equipeId: 'nao-existe' }),
      ).rejects.toThrow(BadRequestException);
      expect(prisma.observacaoMontagem.create).not.toHaveBeenCalled();
    });

    it('usuário sem nome: log usa "Conselho"', async () => {
      prisma.usuario.findUnique.mockResolvedValue({ nome: null });
      await service.criarObservacao(MONTAGEM_ID, 'u1', { texto: 'x' });
      expect(logAtividade.registrar).toHaveBeenCalledWith(
        MONTAGEM_ID,
        'Conselho',
        'CRIOU_OBSERVACAO',
        'Montagem',
      );
    });

    it('lança NotFoundException se a montagem não existir', async () => {
      prisma.montagem.findUnique.mockResolvedValue(null);
      await expect(service.criarObservacao(MONTAGEM_ID, 'u1', { texto: 'x' })).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('apagarObservacao', () => {
    const minha = { id: 'o1', montagemId: MONTAGEM_ID, usuarioId: 'u1', equipe: EQUIPE };

    it('apaga a própria e registra APAGOU_OBSERVACAO', async () => {
      prisma.observacaoMontagem.findUnique.mockResolvedValue(minha);

      await service.apagarObservacao(MONTAGEM_ID, 'o1', 'u1');

      expect(prisma.observacaoMontagem.deleteMany).toHaveBeenCalledWith({
        where: { id: 'o1', montagemId: MONTAGEM_ID, usuarioId: 'u1' },
      });
      expect(logAtividade.registrar).toHaveBeenCalledWith(
        MONTAGEM_ID,
        'Fulana',
        'APAGOU_OBSERVACAO',
        'Eq. de Canto',
      );
    });

    it('observação de outro usuário → NotFoundException e não apaga', async () => {
      prisma.observacaoMontagem.findUnique.mockResolvedValue(minha);
      await expect(service.apagarObservacao(MONTAGEM_ID, 'o1', 'u2')).rejects.toThrow(
        NotFoundException,
      );
      expect(prisma.observacaoMontagem.deleteMany).not.toHaveBeenCalled();
    });

    it('observação de outra montagem → NotFoundException', async () => {
      prisma.observacaoMontagem.findUnique.mockResolvedValue(minha);
      await expect(service.apagarObservacao('outra-montagem', 'o1', 'u1')).rejects.toThrow(
        NotFoundException,
      );
      expect(prisma.observacaoMontagem.deleteMany).not.toHaveBeenCalled();
    });

    it('apagada por outra aba entre a leitura e o delete → NotFoundException, sem log', async () => {
      prisma.observacaoMontagem.findUnique.mockResolvedValue(minha);
      prisma.observacaoMontagem.deleteMany.mockResolvedValue({ count: 0 });
      await expect(service.apagarObservacao(MONTAGEM_ID, 'o1', 'u1')).rejects.toThrow(
        NotFoundException,
      );
      expect(logAtividade.registrar).not.toHaveBeenCalled();
    });

    it('já apagada → NotFoundException', async () => {
      prisma.observacaoMontagem.findUnique.mockResolvedValue(null);
      await expect(service.apagarObservacao(MONTAGEM_ID, 'o1', 'u1')).rejects.toThrow(
        NotFoundException,
      );
    });
  });
  describe('visaoGeral', () => {
    const emAndamento = {
      id: 'm1',
      numeroEncontro: 4,
      data: new Date('2027-02-20'),
      paroquia: { id: 'p1', nome: 'São Carlo' },
      vagas: [
        {
          quantidadeCasais: 1,
          quantidadeRapazes: 1,
          quantidadeMocas: 0,
          quantidadeJovens: 0,
          equipe: { ehCirculos: true },
          alocacoes: [{ status: 'ACEITO' }, { status: 'ACEITO' }],
        },
      ],
      logs: [],
      _count: { observacoes: 2 },
    };

    beforeEach(() => {
      prisma.montagem.findMany.mockResolvedValueOnce([emAndamento]).mockResolvedValueOnce([
        {
          id: 'm0',
          numeroEncontro: 3,
          data: new Date('2026-07-18'),
          paroquia: emAndamento.paroquia,
        },
      ]);
      prisma.paroquia.findMany.mockResolvedValue([
        { id: 'p1', nome: 'São Carlo' },
        { id: 'p2', nome: 'Basílica' },
      ]);
    });

    it('separa em andamento, paróquias sem encontro e finalizadas', async () => {
      const visao = await service.visaoGeral();
      expect(visao.emAndamento).toEqual([
        expect.objectContaining({
          id: 'm1',
          totalVagas: 2,
          aceitas: 2,
          ocupadas: 2,
          circulosFechados: true,
          observacoes: 2,
        }),
      ]);
      expect(visao.semEncontro).toEqual([{ id: 'p2', nome: 'Basílica' }]);
      expect(visao.finalizadas).toEqual([expect.objectContaining({ id: 'm0' })]);
    });

    it('em andamento por data asc e alocações só com status (R8)', async () => {
      await service.visaoGeral();
      const [args] = prisma.montagem.findMany.mock.calls[0];
      expect(args.where).toEqual({ status: 'EM_ANDAMENTO' });
      expect(args.orderBy).toEqual({ data: 'asc' });
      expect(args.include.vagas.select.alocacoes).toEqual({ select: { status: true } });
    });

    it('ultimaMovimentacao null sem log, e a data do log mais recente com log', async () => {
      const semLog = await service.visaoGeral();
      expect(semLog.emAndamento[0].ultimaMovimentacao).toBeNull();

      const quando = new Date('2026-12-01T10:00:00Z');
      prisma.montagem.findMany
        .mockReset()
        .mockResolvedValueOnce([{ ...emAndamento, logs: [{ createdAt: quando }] }])
        .mockResolvedValueOnce([]);
      const comLog = await service.visaoGeral();
      expect(comLog.emAndamento[0].ultimaMovimentacao).toEqual(quando);
    });

    it('finalizadas: as 20 mais recentes', async () => {
      await service.visaoGeral();
      const [args] = prisma.montagem.findMany.mock.calls[1];
      expect(args.where).toEqual({ status: 'FINALIZADA' });
      expect(args.orderBy).toEqual({ data: 'desc' });
      expect(args.take).toBe(20);
    });
  });

  describe('quadrantes', () => {
    it('listarQuadrantes confere a montagem e delega pro QuadrantesService.listar', async () => {
      prisma.montagem.findUnique.mockResolvedValue({ id: MONTAGEM_ID });
      quadrantes.listar.mockResolvedValue([{ id: 'q1' }]);

      await expect(service.listarQuadrantes(MONTAGEM_ID)).resolves.toEqual([{ id: 'q1' }]);
      expect(quadrantes.listar).toHaveBeenCalledWith(MONTAGEM_ID);
    });

    it('listarQuadrantes de montagem inexistente → NotFoundException, sem listar', async () => {
      prisma.montagem.findUnique.mockResolvedValue(null);
      await expect(service.listarQuadrantes(MONTAGEM_ID)).rejects.toThrow(NotFoundException);
      expect(quadrantes.listar).not.toHaveBeenCalled();
    });

    it('baixarQuadrante delega pro paraDownload(montagemId, quadranteId)', async () => {
      prisma.montagem.findUnique.mockResolvedValue({ id: MONTAGEM_ID });
      const arquivo = { registro: { id: 'q1' }, stream: 'stream' };
      quadrantes.paraDownload.mockResolvedValue(arquivo);

      await expect(service.baixarQuadrante(MONTAGEM_ID, 'q1')).resolves.toBe(arquivo);
      expect(quadrantes.paraDownload).toHaveBeenCalledWith(MONTAGEM_ID, 'q1');
    });

    it('baixarQuadrante com id de outra montagem propaga NotFoundException', async () => {
      prisma.montagem.findUnique.mockResolvedValue({ id: MONTAGEM_ID });
      quadrantes.paraDownload.mockRejectedValue(new NotFoundException());
      await expect(service.baixarQuadrante(MONTAGEM_ID, 'q-de-outra')).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});

describe('CreateObservacaoDto', () => {
  const erros = (body: object) => validate(plainToInstance(CreateObservacaoDto, body));

  it('recusa texto só com espaços', async () => {
    expect(await erros({ texto: '   ' })).not.toHaveLength(0);
  });

  it('recusa equipeId que não é UUID', async () => {
    expect(await erros({ texto: 'ok', equipeId: 'abc' })).not.toHaveLength(0);
  });

  it('aceita texto com equipeId UUID ou sem equipeId', async () => {
    expect(await erros({ texto: 'ok' })).toHaveLength(0);
    expect(
      await erros({ texto: 'ok', equipeId: '3f2b8c1e-5d4a-4b6c-9e8f-1a2b3c4d5e6f' }),
    ).toHaveLength(0);
  });
});
