import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
  Query,
  Req,
  Res,
  StreamableFile,
  UseGuards,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { RoleUsuario } from '@prisma/client';
import { ConselhoService } from './conselho.service';
import { QueryConselhoMontagensDto } from './dto/query-conselho-montagens.dto';
import { CreateObservacaoDto } from './dto/create-observacao.dto';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { UsuarioAutenticado } from '../../common/types/usuario-autenticado';

// R8 — Conselho: leitura de qualquer paróquia (em andamento + finalizadas) e observações.
// Não expõe Fichas (regra explícita do R8) — só rotas de Montagem existem neste módulo.
@ApiTags('conselho')
@UseGuards(RolesGuard)
@Roles(RoleUsuario.CONSELHO)
@Controller('conselho/montagens')
export class ConselhoMontagensController {
  constructor(private readonly conselhoService: ConselhoService) {}

  @Get()
  listar(@Query() query: QueryConselhoMontagensDto) {
    return this.conselhoService.listarMontagens(query);
  }

  @Get(':id')
  obter(@Param('id') id: string) {
    return this.conselhoService.obterMontagem(id);
  }

  @Get(':id/observacoes')
  listarObservacoes(@Param('id') id: string, @Req() req: Request & { user: UsuarioAutenticado }) {
    return this.conselhoService.listarObservacoes(id, req.user.id);
  }

  @Post(':id/observacoes')
  criarObservacao(
    @Param('id') id: string,
    @Body() dto: CreateObservacaoDto,
    @Req() req: Request & { user: UsuarioAutenticado },
  ) {
    // `usuarioId` sempre vem do token, nunca do body — R8 exige que toda observação mostre
    // o nome de quem de fato a registrou, não um nome digitado livremente.
    return this.conselhoService.criarObservacao(id, req.user.id, dto);
  }

  @Delete(':id/observacoes/:observacaoId')
  @HttpCode(204)
  apagarObservacao(
    @Param('id') id: string,
    @Param('observacaoId') observacaoId: string,
    @Req() req: Request & { user: UsuarioAutenticado },
  ) {
    return this.conselhoService.apagarObservacao(id, observacaoId, req.user.id);
  }

  @Get(':id/quadrantes')
  listarQuadrantes(@Param('id') id: string) {
    return this.conselhoService.listarQuadrantes(id);
  }

  @Get(':id/quadrantes/:quadranteId/download')
  async baixarQuadrante(
    @Param('id') id: string,
    @Param('quadranteId') quadranteId: string,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { registro, stream } = await this.conselhoService.baixarQuadrante(id, quadranteId);
    res.set({
      'Content-Type': registro.mimeType,
      'Content-Disposition': `attachment; filename="${encodeURIComponent(registro.nomeOriginal)}"`,
    });
    return new StreamableFile(stream);
  }
}
