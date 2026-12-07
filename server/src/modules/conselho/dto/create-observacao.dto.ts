import { IsOptional, IsString, IsUUID, Matches } from 'class-validator';

export class CreateObservacaoDto {
  @IsString()
  @Matches(/\S/, { message: 'Escreva a observação' })
  texto!: string;

  // Observação sobre uma equipe específica; sem equipeId é sobre a montagem inteira.
  @IsOptional()
  @IsUUID()
  equipeId?: string;
}
