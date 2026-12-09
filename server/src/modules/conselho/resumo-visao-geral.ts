import { StatusConvite } from '@prisma/client';

const ATIVOS: StatusConvite[] = ['RASCUNHO', 'CONVIDADO', 'ACEITO'];

type VagaResumivel = {
  quantidadeCasais: number;
  quantidadeRapazes: number;
  quantidadeMocas: number;
  quantidadeJovens: number;
  equipe: { ehCirculos: boolean };
  alocacoes: { status: StatusConvite }[];
};

// Andamento de uma montagem pra Visão geral do Conselho. Mesmas regras do `resumoEquipe` do
// client (quadro e Início da paróquia), pra os números baterem nas duas telas: vagas = casais +
// jovens; Círculos fechados = todas as vagas da equipe com alguém que aceitou (R4).
export function resumirMontagem(vagas: VagaResumivel[]) {
  let totalVagas = 0;
  let aceitas = 0;
  let ocupadas = 0;
  let vagasCirculos = 0;
  let aceitasCirculos = 0;

  for (const vaga of vagas) {
    const vagasDaVaga =
      vaga.quantidadeCasais + vaga.quantidadeRapazes + vaga.quantidadeMocas + vaga.quantidadeJovens;
    const aceitasDaVaga = vaga.alocacoes.filter((a) => a.status === 'ACEITO').length;
    totalVagas += vagasDaVaga;
    aceitas += aceitasDaVaga;
    ocupadas += vaga.alocacoes.filter((a) => ATIVOS.includes(a.status)).length;
    if (vaga.equipe.ehCirculos) {
      vagasCirculos += vagasDaVaga;
      aceitasCirculos += aceitasDaVaga;
    }
  }

  const circulosFechados = vagasCirculos > 0 && aceitasCirculos >= vagasCirculos;
  return { totalVagas, aceitas, ocupadas, circulosFechados };
}
