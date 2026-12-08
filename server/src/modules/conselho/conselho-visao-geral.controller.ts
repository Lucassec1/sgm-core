import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { RoleUsuario } from '@prisma/client';
import { ConselhoService } from './conselho.service';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';

// Início do Conselho (R8): andamento dos encontros de todas as paróquias, só leitura.
@ApiTags('conselho')
@UseGuards(RolesGuard)
@Roles(RoleUsuario.CONSELHO)
@Controller('conselho/visao-geral')
export class ConselhoVisaoGeralController {
  constructor(private readonly conselhoService: ConselhoService) {}

  @Get()
  visaoGeral() {
    return this.conselhoService.visaoGeral();
  }
}
