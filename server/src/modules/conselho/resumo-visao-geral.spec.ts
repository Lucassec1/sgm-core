import { StatusConvite } from '@prisma/client';
import { resumirMontagem } from './resumo-visao-geral';

function vaga(
  qtd: { casais?: number; rapazes?: number; mocas?: number; jovens?: number },
  status: StatusConvite[] = [],
  ehCirculos = false,
) {
  return {
    quantidadeCasais: qtd.casais ?? 0,
    quantidadeRapazes: qtd.rapazes ?? 0,
    quantidadeMocas: qtd.mocas ?? 0,
    quantidadeJovens: qtd.jovens ?? 0,
    equipe: { ehCirculos },
    alocacoes: status.map((s) => ({ status: s })),
  };
}

describe('resumirMontagem', () => {
  it('soma casais e jovens de todas as vagas', () => {
    const r = resumirMontagem([vaga({ casais: 2, rapazes: 3 }), vaga({ mocas: 4, jovens: 1 })]);
    expect(r.totalVagas).toBe(10);
  });

  it('aceitas conta só ACEITO', () => {
    const r = resumirMontagem([vaga({ rapazes: 3 }, ['ACEITO', 'CONVIDADO', 'ACEITO'])]);
    expect(r.aceitas).toBe(2);
  });

  it('ocupadas conta RASCUNHO, CONVIDADO e ACEITO', () => {
    const r = resumirMontagem([vaga({ rapazes: 5 }, ['RASCUNHO', 'CONVIDADO', 'ACEITO'])]);
    expect(r.ocupadas).toBe(3);
  });

  it('RECUSADO, DESISTIU e SUBSTITUIDO não contam', () => {
    const r = resumirMontagem([vaga({ rapazes: 5 }, ['RECUSADO', 'DESISTIU', 'SUBSTITUIDO'])]);
    expect(r.aceitas).toBe(0);
    expect(r.ocupadas).toBe(0);
  });

  it('sem vagas: tudo zero e Círculos em aberto', () => {
    expect(resumirMontagem([])).toEqual({
      totalVagas: 0,
      aceitas: 0,
      ocupadas: 0,
      circulosFechados: false,
    });
  });

  it('Círculos sem alocação ficam em aberto', () => {
    expect(resumirMontagem([vaga({ casais: 1 }, [], true)]).circulosFechados).toBe(false);
  });

  it('Círculos com um CONVIDADO ficam em aberto', () => {
    const r = resumirMontagem([vaga({ casais: 2 }, ['ACEITO', 'CONVIDADO'], true)]);
    expect(r.circulosFechados).toBe(false);
  });

  it('Círculos com todos os presentes aceitos mas vaga sobrando ficam em aberto', () => {
    const r = resumirMontagem([vaga({ casais: 3 }, ['ACEITO', 'ACEITO'], true)]);
    expect(r.circulosFechados).toBe(false);
  });

  it('Círculos com todas as vagas aceitas ficam fechados, mesmo com uma recusa antiga', () => {
    const r = resumirMontagem([
      vaga({ casais: 1 }, ['ACEITO'], true),
      vaga({ rapazes: 1 }, ['RECUSADO', 'ACEITO'], true),
    ]);
    expect(r.circulosFechados).toBe(true);
  });
});
