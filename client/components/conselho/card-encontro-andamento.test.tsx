import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { EncontroAndamento } from '@/lib/api/conselho';
import { CardEncontroAndamento } from './card-encontro-andamento';

const BASE: EncontroAndamento = {
  id: 'm1',
  numeroEncontro: 4,
  data: '2027-02-20T12:00:00.000Z',
  paroquia: { id: 'p1', nome: 'Paróquia São Carlo Acutis' },
  totalVagas: 179,
  aceitas: 123,
  ocupadas: 143,
  circulosFechados: true,
  ultimaMovimentacao: null,
  observacoes: 3,
};

describe('CardEncontroAndamento', () => {
  it('mostra paróquia, encontro em romano e data', () => {
    render(<CardEncontroAndamento encontro={BASE} />);
    expect(screen.getByText('Paróquia São Carlo Acutis')).toBeInTheDocument();
    expect(screen.getByText(/IV Encontro · 20\/02\/2027/)).toBeInTheDocument();
  });

  it('barra e "123 de 179 aceitos", com convidados/rascunho quando houver', () => {
    render(<CardEncontroAndamento encontro={BASE} />);
    expect(screen.getByRole('progressbar')).toBeInTheDocument();
    expect(screen.getByText('123 de 179 aceitos')).toBeInTheDocument();
    expect(screen.getByText('+20 convidados ou em rascunho')).toBeInTheDocument();
  });

  it('sem convidados/rascunho não mostra a linha extra', () => {
    render(<CardEncontroAndamento encontro={{ ...BASE, ocupadas: 123 }} />);
    expect(screen.queryByText(/convidados ou em rascunho/)).not.toBeInTheDocument();
  });

  it('Círculos fechados ou em aberto', () => {
    const { rerender } = render(<CardEncontroAndamento encontro={BASE} />);
    expect(screen.getByText('Círculos fechados')).toBeInTheDocument();
    rerender(<CardEncontroAndamento encontro={{ ...BASE, circulosFechados: false }} />);
    expect(screen.getByText('Círculos em aberto')).toBeInTheDocument();
  });

  it('observações só quando há', () => {
    const { rerender } = render(<CardEncontroAndamento encontro={BASE} />);
    expect(screen.getByText('3 observações do Conselho')).toBeInTheDocument();
    rerender(<CardEncontroAndamento encontro={{ ...BASE, observacoes: 1 }} />);
    expect(screen.getByText('1 observação do Conselho')).toBeInTheDocument();
    rerender(<CardEncontroAndamento encontro={{ ...BASE, observacoes: 0 }} />);
    expect(screen.queryByText(/observaç/)).not.toBeInTheDocument();
  });

  it('Abrir montagem leva pra montagem do Conselho', () => {
    render(<CardEncontroAndamento encontro={BASE} />);
    expect(screen.getByRole('link', { name: 'Abrir montagem' })).toHaveAttribute(
      'href',
      '/conselho/montagem/m1',
    );
  });

  it('montagem sem vagas não quebra: 0 de 0 aceitos', () => {
    render(
      <CardEncontroAndamento encontro={{ ...BASE, totalVagas: 0, aceitas: 0, ocupadas: 0 }} />,
    );
    expect(screen.getByText('0 de 0 aceitos')).toBeInTheDocument();
  });

  it('sem log mostra "Sem movimentação"', () => {
    render(<CardEncontroAndamento encontro={BASE} />);
    expect(screen.getByText('Sem movimentação')).toBeInTheDocument();
  });
});
