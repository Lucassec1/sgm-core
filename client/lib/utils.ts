import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { apiClient } from './api-client';
import type { VagaMontagem } from './types';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// `fotoUrl` pode ser um caminho relativo servido pela API (upload real — proposta #4, ver
// docs/historico/propostas.md) ou uma URL externa completa (dado antigo, de quando o campo era um link
// colado à mão). Só o primeiro caso precisa do prefixo do host da API.
export function fotoSrc(fotoUrl?: string | null): string | undefined {
  if (!fotoUrl) return undefined;
  return fotoUrl.startsWith('http') ? fotoUrl : `${apiClient.baseUrl}${fotoUrl}`;
}

// Agrupa as vagas por equipe, na ordem de exibição das 16 equipes (Equipe.ordem) — usado no
// Quadro de equipes, no painel do Início e na visão do Conselho.
export function agruparVagasPorEquipe(vagas: VagaMontagem[]) {
  const grupos = new Map<string, VagaMontagem[]>();
  for (const vaga of vagas) {
    const lista = grupos.get(vaga.equipeId) ?? [];
    lista.push(vaga);
    grupos.set(vaga.equipeId, lista);
  }
  return [...grupos.values()].sort((a, b) => a[0].equipe.ordem - b[0].equipe.ordem);
}

// A API devolve campos opcionais como `null`; react-hook-form espera `undefined` pra
// casar com o tipo inferido do schema zod (`string | undefined`, não `string | null`).
export function nullsToUndefined<T extends object>(
  obj: T,
): { [K in keyof T]: Exclude<T[K], null> | undefined } {
  return Object.fromEntries(
    Object.entries(obj).map(([key, value]) => [key, value === null ? undefined : value]),
  ) as never;
}

// Iniciais do avatar — uma regra só pro sistema inteiro. Pessoa: primeira letra do primeiro e do
// último nome ("Beatriz Almeida Santos" → "BS"). Casal: passe os dois nomes, uma letra de cada
// ("Gabriel", "Yasmin" → "GY").
export function iniciais(...nomes: string[]): string {
  const partes =
    nomes.length > 1
      ? nomes.map((n) => n.trim().split(/\s+/)[0])
      : (nomes[0] ?? '').trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return '';
  const letras = partes.length === 1 ? [partes[0]] : [partes[0], partes[partes.length - 1]];
  return letras
    .map((p) => p.charAt(0))
    .join('')
    .toUpperCase();
}

// Número do encontro da ficha é opcional por enquanto (design de 30/11/2026) — vazio vira "—".
export function encontroLabel(numero: number | null | undefined): string {
  return numero ? `${numero}º Encontro` : 'Encontro —';
}

const ROMANOS: [number, string][] = [
  [1000, 'M'],
  [900, 'CM'],
  [500, 'D'],
  [400, 'CD'],
  [100, 'C'],
  [90, 'XC'],
  [50, 'L'],
  [40, 'XL'],
  [10, 'X'],
  [9, 'IX'],
  [5, 'V'],
  [4, 'IV'],
  [1, 'I'],
];

// Encontros do Segue-me são numerados em romano (XVI, XVII…).
export function romano(numero: number): string {
  let resto = numero;
  let texto = '';
  for (const [valor, simbolo] of ROMANOS) {
    while (resto >= valor) {
      texto += simbolo;
      resto -= valor;
    }
  }
  return texto;
}

// Encontro que a pessoa vivenciou, como aparece na ficha: "VI Encontro" (própria paróquia) ou
// "XVI PSCJ" (outra paróquia — `paroquiaVivencia`).
export function encontroDaFicha(ficha: {
  numeroEncontro: number | null;
  paroquiaVivencia?: string | null;
}): string {
  const encontro = ficha.numeroEncontro ? romano(ficha.numeroEncontro) : 'Encontro —';
  if (ficha.paroquiaVivencia) return `${encontro} ${ficha.paroquiaVivencia}`;
  return ficha.numeroEncontro ? `${encontro} Encontro` : encontro;
}
