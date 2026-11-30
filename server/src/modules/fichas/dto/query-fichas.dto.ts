import { Transform, Type } from 'class-transformer';
import { IsBoolean, IsEnum, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';
import { SituacaoFicha } from '@prisma/client';

// Filtros da Lista de Fichas — ver docs/ux-e-fluxos.md, seção 2 (busca por nome, encontro e status).
export class QueryFichasDto {
  @IsOptional() @IsString() nome?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  numeroEncontro?: number;

  // Fichas sem número do encontro (campo opcional desde 30/11/2026).
  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  semEncontro?: boolean;

  @IsOptional() @IsEnum(SituacaoFicha) situacao?: SituacaoFicha;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize?: number;
}
