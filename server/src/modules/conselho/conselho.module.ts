import { Module } from '@nestjs/common';
import { ConselhoMontagensController } from './conselho-montagens.controller';
import { ConselhoService } from './conselho.service';
import { ConselhoVisaoGeralController } from './conselho-visao-geral.controller';
import { MontagemModule } from '../montagem/montagem.module';

@Module({
  imports: [MontagemModule],
  controllers: [ConselhoMontagensController, ConselhoVisaoGeralController],
  providers: [ConselhoService],
})
export class ConselhoModule {}
