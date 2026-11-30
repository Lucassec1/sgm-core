import { IsBoolean, IsInt, IsNotEmpty, IsOptional, IsString, IsUUID, Min } from 'class-validator';

// Serviço numa equipe de encontro de outra paróquia (fora do sistema) — conta pra R2/R3.
export class CreateServicoExternoDto {
  @IsString() @IsNotEmpty() paroquiaNome!: string;

  @IsInt()
  @Min(1)
  numeroEncontro!: number;

  @IsUUID() equipeId!: string;

  @IsOptional() @IsBoolean() coordenou?: boolean;
}
