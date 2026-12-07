import { Module } from '@nestjs/common';
import { ConselhoMontagensController } from './conselho-montagens.controller';
import { ConselhoService } from './conselho.service';
import { MontagemModule } from '../montagem/montagem.module';

@Module({
  imports: [MontagemModule],
  controllers: [ConselhoMontagensController],
  providers: [ConselhoService],
})
export class ConselhoModule {}
