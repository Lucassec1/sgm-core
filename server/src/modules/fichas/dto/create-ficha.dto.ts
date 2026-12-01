import {
  IsBoolean,
  IsDateString,
  IsEmail,
  IsEnum,
  IsInt,
  IsOptional,
  IsUUID,
  ValidateIf,
  IsString,
  Min,
  MinLength,
} from 'class-validator';
import { CorCirculo, SituacaoFicha, Sexo } from '@prisma/client';
import { EmptyToUndefined } from '../../../common/transformers/empty-to-undefined.transformer';

export class CreateFichaDto {
  // Identificação
  @IsString()
  @MinLength(3)
  nomeCompleto!: string;

  @IsEnum(Sexo)
  sexo!: Sexo;

  @IsDateString()
  dataNascimento!: string;

  @IsOptional() @IsString() naturalidade?: string;

  @IsString()
  telefone!: string;

  @EmptyToUndefined() @IsOptional() @IsEmail() email?: string;
  @IsOptional() @IsString() fotoUrl?: string;

  // Endereço
  @IsOptional() @IsString() logradouro?: string;
  @IsOptional() @IsString() numero?: string;
  @IsOptional() @IsString() complemento?: string;
  @IsOptional() @IsString() bairro?: string;
  @IsOptional() @IsString() cidade?: string;
  @IsOptional() @IsString() estado?: string;
  @IsOptional() @IsString() cep?: string;

  // Filiação
  @IsOptional() @IsString() nomePai?: string;
  @IsOptional() @IsString() nomeMae?: string;

  // Escolaridade
  @IsOptional() @IsString() grauEscolaridade?: string;
  @IsOptional() @IsString() curso?: string;
  @IsOptional() @IsString() instituicao?: string;
  @IsOptional() @IsString() situacaoEscolar?: string;

  // Religião
  @IsOptional() @IsString() religiao?: string;
  @IsOptional() @IsString() igrejaQueFrequenta?: string;
  @IsOptional() @IsBoolean() participaOutroMovimento?: boolean;
  @IsOptional() @IsString() qualMovimento?: string;
  @IsOptional() @IsBoolean() sacramentoBatismo?: boolean;
  @IsOptional() @IsBoolean() sacramentoEucaristia?: boolean;
  @IsOptional() @IsBoolean() sacramentoCrisma?: boolean;

  // Convite
  @IsOptional() @IsString() nomeConvidante?: string;
  @IsOptional() @IsString() telefoneConvidante?: string;
  @IsOptional() @IsString() enderecoConvidante?: string;

  @IsOptional() @IsString() observacoes?: string;

  // Opcionais por enquanto (design de 30/11/2026); null limpa no update.
  @ValidateIf((_, v) => v !== null && v !== undefined)
  @IsInt()
  @Min(1)
  numeroEncontro?: number | null;

  @ValidateIf((_, v) => v !== null && v !== undefined)
  @IsEnum(CorCirculo)
  corCirculo?: CorCirculo | null;

  // Paróquia onde vivenciou, quando não foi a própria (ex.: "PSCJ"); null limpa.
  @ValidateIf((_, v) => v !== null && v !== undefined)
  @IsString()
  paroquiaVivencia?: string | null;

  @IsOptional() @IsEnum(SituacaoFicha) situacao?: SituacaoFicha;
  @IsOptional() @IsString() motivoDesativacao?: string;

  // R3, Grupo B (módulo Montagem) — marcado manualmente até o Auth existir de verdade.
  @IsOptional() @IsBoolean() jaFoiEquipeDirigente?: boolean;

  // Consentimento LGPD — registra que o termo em papel foi coletado (ver docs/producao.md).
  @IsOptional() @IsBoolean() termoAssinado?: boolean;
  @EmptyToUndefined() @IsOptional() @IsDateString() termoAssinadoEm?: string;

  // Sementeira (implantação): jovem da afilhada que vivenciou na madrinha. Marcado pela madrinha
  // enquanto o vínculo está na Sementeira; null desmarca.
  @ValidateIf((_, v) => v !== null && v !== undefined) @IsUUID() sementeiraDeId?: string | null;
}
