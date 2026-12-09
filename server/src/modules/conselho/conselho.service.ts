import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { LogAtividadeService } from '../montagem/log-atividade.service';
import { QuadrantesService } from '../montagem/quadrantes.service';
import { QueryConselhoMontagensDto } from './dto/query-conselho-montagens.dto';
import { CreateObservacaoDto } from './dto/create-observacao.dto';
import { resumirMontagem } from './resumo-visao-geral';

// Leitura cross-paróquia de Montagem pro Conselho (R8: "acesso somente leitura... visualizar a
// montagem em andamento em tempo real e as montagens finalizadas de qualquer paróquia... não
// tem acesso às fichas, apenas à montagem"). Consulta o Prisma direto em vez de reusar
// MontagensService — aquele service agora exige e valida paroquiaId em todo método (R7, pro
// caso de conta PAROQUIA), o que não se aplica aqui: o Conselho não tem uma paroquiaId fixa e
// tem permissão de ler qualquer paróquia, então a checagem de posse não se aplica.
const VAGAS_INCLUDE = {
  vagas: {
    include: {
      equipe: true,
      cargo: true,
      // Só o nome — R8 veda acesso às fichas, então telefone, endereço etc. não saem daqui.
      alocacoes: {
        include: {
          ficha: { select: { id: true, nomeCompleto: true } },
          fichaCasal: { select: { id: true, nomeEle: true, nomeEla: true } },
        },
      },
    },
    orderBy: [{ equipe: { ordem: 'asc' as const } }, { cargo: { ordem: 'asc' as const } }],
  },
};

const OBSERVACAO_INCLUDE = {
  usuario: { select: { nome: true } },
  equipe: { select: { id: true, nome: true, slug: true } },
};

@Injectable()
export class ConselhoService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly logAtividade: LogAtividadeService,
    private readonly quadrantes: QuadrantesService,
  ) {}

  async listarMontagens(query: QueryConselhoMontagensDto) {
    const { paroquiaId, status, page = 1, pageSize = 20 } = query;
    const where = { ...(paroquiaId && { paroquiaId }), ...(status && { status }) };

    const [items, total] = await Promise.all([
      this.prisma.montagem.findMany({
        where,
        include: { paroquia: { select: { id: true, nome: true } } },
        skip: (page - 1) * pageSize,
        take: pageSize,
        orderBy: [{ paroquia: { nome: 'asc' } }, { numeroEncontro: 'desc' }],
      }),
      this.prisma.montagem.count({ where }),
    ]);

    return { items, total, page, pageSize };
  }

  async obterMontagem(id: string) {
    const montagem = await this.prisma.montagem.findUnique({
      where: { id },
      include: { paroquia: { select: { id: true, nome: true } }, ...VAGAS_INCLUDE },
    });
    if (!montagem) {
      throw new NotFoundException(`Montagem ${id} não encontrada`);
    }
    return montagem;
  }

  // Visão geral (início do Conselho): o andamento de cada encontro em andamento, as paróquias sem
  // encontro e os últimos finalizados. Das alocações só sai o status — nada de ficha (R8).
  async visaoGeral() {
    const [andamento, finalizadas, paroquias] = await Promise.all([
      this.prisma.montagem.findMany({
        where: { status: 'EM_ANDAMENTO' },
        orderBy: { data: 'asc' },
        include: {
          paroquia: { select: { id: true, nome: true } },
          vagas: {
            select: {
              quantidadeCasais: true,
              quantidadeRapazes: true,
              quantidadeMocas: true,
              quantidadeJovens: true,
              equipe: { select: { ehCirculos: true } },
              alocacoes: { select: { status: true } },
            },
          },
          logs: { select: { createdAt: true }, orderBy: { createdAt: 'desc' }, take: 1 },
          _count: { select: { observacoes: true } },
        },
      }),
      this.prisma.montagem.findMany({
        where: { status: 'FINALIZADA' },
        orderBy: { data: 'desc' },
        take: 20,
        select: {
          id: true,
          numeroEncontro: true,
          data: true,
          paroquia: { select: { id: true, nome: true } },
        },
      }),
      this.prisma.paroquia.findMany({ orderBy: { nome: 'asc' }, select: { id: true, nome: true } }),
    ]);

    const comEncontro = new Set(andamento.map((m) => m.paroquia.id));
    return {
      emAndamento: andamento.map((m) => ({
        id: m.id,
        numeroEncontro: m.numeroEncontro,
        data: m.data,
        paroquia: m.paroquia,
        ...resumirMontagem(m.vagas),
        ultimaMovimentacao: m.logs[0]?.createdAt ?? null,
        observacoes: m._count.observacoes,
      })),
      semEncontro: paroquias.filter((p) => !comEncontro.has(p.id)),
      finalizadas,
    };
  }

  // `minha` diz ao client em quais mostrar "Apagar" — só quem escreveu apaga.
  async listarObservacoes(montagemId: string, usuarioId: string) {
    await this.obterMontagem(montagemId);
    const observacoes = await this.prisma.observacaoMontagem.findMany({
      where: { montagemId },
      include: OBSERVACAO_INCLUDE,
      orderBy: { createdAt: 'desc' },
    });
    return observacoes.map((o) => ({ ...o, minha: o.usuarioId === usuarioId }));
  }

  async criarObservacao(montagemId: string, usuarioId: string, dto: CreateObservacaoDto) {
    await this.obterMontagem(montagemId);
    const equipe = dto.equipeId
      ? await this.prisma.equipe.findUnique({ where: { id: dto.equipeId } })
      : null;
    if (dto.equipeId && !equipe) throw new BadRequestException('Equipe não encontrada');

    const observacao = await this.prisma.observacaoMontagem.create({
      data: { montagemId, usuarioId, texto: dto.texto, equipeId: equipe?.id ?? null },
      include: OBSERVACAO_INCLUDE,
    });
    await this.registrarLog(montagemId, usuarioId, 'CRIOU_OBSERVACAO', equipe?.nome);
    return { ...observacao, minha: true };
  }

  // De outra pessoa ou de outra montagem responde 404 — não revela que a observação existe.
  async apagarObservacao(montagemId: string, observacaoId: string, usuarioId: string) {
    const observacao = await this.prisma.observacaoMontagem.findUnique({
      where: { id: observacaoId },
      include: { equipe: { select: { nome: true } } },
    });
    if (!observacao || observacao.montagemId !== montagemId || observacao.usuarioId !== usuarioId) {
      throw new NotFoundException('Observação não encontrada');
    }
    // Condicional: se outra aba apagou entre a leitura e aqui, vira 404 em vez de erro do Prisma.
    const { count } = await this.prisma.observacaoMontagem.deleteMany({
      where: { id: observacaoId, montagemId, usuarioId },
    });
    if (!count) throw new NotFoundException('Observação não encontrada');
    await this.registrarLog(montagemId, usuarioId, 'APAGOU_OBSERVACAO', observacao.equipe?.nome);
  }

  // Quadrantes: o Conselho só lista e baixa (R8) — enviar e apagar continuam com a paróquia.
  async listarQuadrantes(montagemId: string) {
    await this.obterMontagem(montagemId);
    return this.quadrantes.listar(montagemId);
  }

  async baixarQuadrante(montagemId: string, quadranteId: string) {
    await this.obterMontagem(montagemId);
    return this.quadrantes.paraDownload(montagemId, quadranteId);
  }

  // R9: toda alteração na montagem entra no log, com o nome da conta de Conselho.
  private async registrarLog(
    montagemId: string,
    usuarioId: string,
    acao: string,
    equipeNome?: string,
  ) {
    const usuario = await this.prisma.usuario.findUnique({
      where: { id: usuarioId },
      select: { nome: true },
    });
    await this.logAtividade.registrar(
      montagemId,
      usuario?.nome ?? 'Conselho',
      acao,
      equipeNome ?? 'Montagem',
    );
  }
}
