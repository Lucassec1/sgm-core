import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { Alocacao, StatusConvite, VagaMontagem } from '@/lib/types';
import { ResumoMontagemConselho } from './resumo-montagem-conselho';

function vaga(ehCirculos: boolean, casais: number, status: StatusConvite[]) {
  return {
    id: `v-${ehCirculos}-${casais}`,
    equipeId: ehCirculos ? 'circ' : 'outra',
    equipe: { id: 'e', nome: 'X', slug: 'x', ordem: 1, ehCirculos },
    cargo: { id: 'c', nome: 'Componentes', ordem: 1 },
    quantidadeCasais: casais,
    quantidadeRapazes: 0,
    quantidadeMocas: 0,
    alocacoes: status.map((s, i) => ({ id: `a${i}`, status: s }) as unknown as Alocacao),
  } as unknown as VagaMontagem & { alocacoes: Alocacao[] };
}

describe('ResumoMontagemConselho', () => {
  it('preenchimento geral e contagem por status', () => {
    render(
      <ResumoMontagemConselho
        data="2099-01-01T12:00:00.000Z"
        vagas={[
          vaga(true, 2, ['ACEITO', 'ACEITO']),
          vaga(false, 4, ['RASCUNHO', 'CONVIDADO', 'RECUSADO', 'DESISTIU']),
        ]}
      />,
    );
    expect(screen.getByText('2 de 6 aceitos')).toBeInTheDocument();
    expect(
      screen.getByText('Rascunho 1 · Convidado 1 · Aceito 2 · Recusou/desistiu 2'),
    ).toBeInTheDocument();
  });

  it('Círculos fechados quando todas as vagas deles aceitaram, em aberto senão', () => {
    const { rerender } = render(
      <ResumoMontagemConselho
        data="2099-01-01T12:00:00.000Z"
        vagas={[vaga(true, 2, ['ACEITO', 'ACEITO'])]}
      />,
    );
    expect(screen.getByText('Círculos fechados')).toBeInTheDocument();
    rerender(
      <ResumoMontagemConselho
        data="2099-01-01T12:00:00.000Z"
        vagas={[vaga(true, 2, ['ACEITO'])]}
      />,
    );
    expect(screen.getByText('Círculos em aberto')).toBeInTheDocument();
  });

  it('mostra os dias até o encontro', () => {
    render(<ResumoMontagemConselho data="2099-01-01T12:00:00.000Z" vagas={[]} />);
    expect(screen.getByText(/^faltam \d+ dias$/)).toBeInTheDocument();
  });
});
