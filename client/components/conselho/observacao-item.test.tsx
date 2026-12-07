import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ObservacaoItem } from './observacao-item';

const OBS = {
  id: 'o1',
  texto: 'Rever coordenação',
  createdAt: '2026-12-07T20:00:00Z',
  usuario: { nome: 'Ana' },
  minha: true,
};

describe('ObservacaoItem', () => {
  it('depois do Sim a confirmação continua aberta, sem Apagar à vista, até a exclusão terminar', () => {
    const onApagar = vi.fn();
    const { rerender } = render(<ObservacaoItem observacao={OBS} onApagar={onApagar} />);
    fireEvent.click(screen.getByRole('button', { name: 'Apagar' }));
    fireEvent.click(screen.getByRole('button', { name: 'Sim' }));
    expect(onApagar).toHaveBeenCalledTimes(1);

    rerender(<ObservacaoItem observacao={OBS} onApagar={onApagar} apagando />);
    expect(screen.getByText('Apagar esta observação?')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Apagar' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Sim' })).toBeDisabled();
  });
});
