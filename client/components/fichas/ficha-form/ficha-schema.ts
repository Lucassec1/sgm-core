import { z } from 'zod';

// Validação do formulário de Ficha do Jovem — mesmas regras que antes moravam em ficha-form.tsx.
export const fichaSchema = z.object({
  nomeCompleto: z.string().min(3, 'Informe o nome completo'),
  sexo: z.enum(['RAPAZ', 'MOCA'], { required_error: 'Selecione o sexo' }),
  dataNascimento: z.string().min(1, 'Informe a data de nascimento'),
  naturalidade: z.string().optional(),
  telefone: z.string().min(1, 'Informe o telefone'),
  email: z.string().email('E-mail inválido').optional().or(z.literal('')),
  // Opcionais por enquanto (design de 30/11/2026): vazio vai como null pro server.
  numeroEncontro: z.preprocess(
    (v) => (v === '' || v === null || v === undefined ? null : Number(v)),
    z.number().int().min(1, 'O número do encontro começa em 1').nullable(),
  ),
  corCirculo: z
    .enum(['VERMELHO', 'AZUL', 'VERDE', 'AMARELO', 'ROSA', 'LARANJA'])
    .nullish()
    .transform((v) => v ?? null),
  // Paróquia onde vivenciou, quando não foi a própria (ex.: "PSCJ"); vazio vai como null.
  paroquiaVivencia: z
    .string()
    .nullish()
    .transform((v) => v?.trim() || null),
  logradouro: z.string().optional(),
  numero: z.string().optional(),
  complemento: z.string().optional(),
  bairro: z.string().optional(),
  cidade: z.string().optional(),
  estado: z.string().optional(),
  cep: z.string().optional(),
  nomePai: z.string().optional(),
  nomeMae: z.string().optional(),
  grauEscolaridade: z.string().optional(),
  curso: z.string().optional(),
  instituicao: z.string().optional(),
  situacaoEscolar: z.string().optional(),
  religiao: z.string().optional(),
  igrejaQueFrequenta: z.string().optional(),
  participaOutroMovimento: z.boolean().optional(),
  qualMovimento: z.string().optional(),
  sacramentoBatismo: z.boolean().optional(),
  sacramentoEucaristia: z.boolean().optional(),
  sacramentoCrisma: z.boolean().optional(),
  nomeConvidante: z.string().optional(),
  telefoneConvidante: z.string().optional(),
  enderecoConvidante: z.string().optional(),
  observacoes: z.string().optional(),
  situacao: z.enum(['ATIVA', 'INATIVA']).optional(),
  motivoDesativacao: z.string().optional(),
  // Sementeira (implantação): marcado pela madrinha; null desmarca.
  sementeiraDeId: z.string().nullable().optional(),
});

export type FichaFormValues = z.infer<typeof fichaSchema>;
