// Carga de fichas a partir de planilha (design de 30/11/2026, docs/superpowers/specs/
// 2026-11-30-fichas-carga-basilica-design.md). Funções puras — o script em
// prisma/import-fichas-csv.ts lê o arquivo, consulta o banco e grava.

export type LinhaCsv = Record<string, string>;

// CSV com cabeçalho na 1ª linha; campo entre aspas duplas pode ter vírgula e "" (aspas escapadas).
export function parseCsv(texto: string): LinhaCsv[] {
  const linhas: string[][] = [];
  let campo = '';
  let linha: string[] = [];
  let entreAspas = false;
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];
    if (entreAspas) {
      if (c === '"' && texto[i + 1] === '"') {
        campo += '"';
        i++;
      } else if (c === '"') {
        entreAspas = false;
      } else {
        campo += c;
      }
    } else if (c === '"') {
      entreAspas = true;
    } else if (c === ',') {
      linha.push(campo);
      campo = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && texto[i + 1] === '\n') i++;
      linha.push(campo);
      linhas.push(linha);
      linha = [];
      campo = '';
    } else {
      campo += c;
    }
  }
  if (campo !== '' || linha.length > 0) {
    linha.push(campo);
    linhas.push(linha);
  }
  const [cabecalho, ...dados] = linhas.filter((l) => l.some((v) => v.trim() !== ''));
  if (!cabecalho) return [];
  return dados.map((valores) =>
    Object.fromEntries(cabecalho.map((nome, i) => [nome.trim(), (valores[i] ?? '').trim()])),
  );
}

export interface Endereco {
  logradouro: string;
  numero?: string;
  bairro?: string;
  cidade?: string;
  estado?: string;
  casou: boolean;
}

// "Rua X, 488 – Bairro, Cidade - UF" (travessão ou hífen entre número e bairro).
const PADRAO_ENDERECO = /^(.+?),\s*(\S+)\s+[–-]\s+(.+?),\s*(.+?)\s+-\s+([A-Z]{2})$/;

export function parseEndereco(texto: string): Endereco {
  const m = PADRAO_ENDERECO.exec(texto.trim());
  if (!m) return { logradouro: texto.trim(), casou: false };
  const [, logradouro, numero, bairro, cidade, estado] = m;
  return { logradouro, numero, bairro, cidade, estado, casou: true };
}

// "dd/mm" + ano. Meio-dia UTC pra data não virar o dia anterior em nenhum fuso.
export function parseNascimento(ddmm: string, ano: number): Date {
  const m = /^(\d{2})\/(\d{2})$/.exec(ddmm.trim());
  if (!m) throw new Error(`Nascimento fora do formato dd/mm: "${ddmm}"`);
  const [dia, mes] = [Number(m[1]), Number(m[2])];
  const data = new Date(Date.UTC(ano, mes - 1, dia, 12));
  if (data.getUTCMonth() !== mes - 1 || data.getUTCDate() !== dia) {
    throw new Error(`Nascimento inválido: "${ddmm}"`);
  }
  return data;
}

// Sem acento, minúsculo e sem o prefixo "Equipe d(a|o|e)(s)" — "Equipe da Animação" → "animacao".
export function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()
    .replace(/^equipe\s+d[aoe]s?\s+/, '');
}

export function casarEquipe(
  nome: string,
  equipes: { id: string; nome: string }[],
): string | undefined {
  const alvo = normalizar(nome);
  return equipes.find((e) => normalizar(e.nome) === alvo)?.id;
}

export interface OpcoesFicha {
  sexo: 'RAPAZ' | 'MOCA';
  anoProvisorio: number;
  dataImportacao: string;
  paroquiaServico: string;
}

// Dados da Ficha (sem paroquiaId). Número do encontro e cor do círculo ficam de fora — a planilha
// não traz (campos opcionais por enquanto).
export function montarFicha(linha: LinhaCsv, opcoes: OpcoesFicha) {
  const { logradouro, numero, bairro, cidade, estado } = parseEndereco(linha.endereco ?? '');
  const origem =
    normalizar(linha.tipo ?? '') === 'sementeira'
      ? `Sementeira — vivenciou na ${opcoes.paroquiaServico}.`
      : `${linha.tipo}.`;
  return {
    nomeCompleto: linha.nome,
    sexo: opcoes.sexo,
    dataNascimento: parseNascimento(linha.nascimento ?? '', opcoes.anoProvisorio),
    telefone: linha.telefone,
    email: linha.email || null,
    logradouro,
    numero,
    bairro,
    cidade,
    estado,
    observacoes: `${origem} Ano de nascimento provisório (importação ${opcoes.dataImportacao}).`,
  };
}
