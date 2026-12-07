import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/hooks/use-conselho', () => ({
  useCriarObservacao: vi.fn(),
  useApagarObservacao: vi.fn(),
}));

import { useApagarObservacao, useCriarObservacao } from '@/lib/hooks/use-conselho';
import type { ObservacaoConselho } from '@/lib/types';
import { ObservacoesEquipeSheet } from './observacoes-equipe-sheet';

const criar = vi.fn();
const apagar = vi.fn();
const EQUIPE = { id: 'eq-1', nome: 'Eq. de Canto', slug: 'canto' };

function obs(id: string, minha: boolean): ObservacaoConselho {
  return {
    id,
    texto: `Observação ${id}`,
    createdAt: '2026-12-07T20:00:00Z',
    usuario: { nome: minha ? 'Eu' : 'Outra pessoa' },
    equipeId: EQUIPE.id,
    equipe: EQUIPE,
    minha,
  };
}

function renderizar(observacoes: ObservacaoConselho[]) {
  render(
    <ObservacoesEquipeSheet
      montagemId="m1"
      equipe={EQUIPE}
      observacoes={observacoes}
      open
      onOpenChange={() => {}}
    />,
  );
}

describe('ObservacoesEquipeSheet', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useCriarObservacao).mockReturnValue({
      mutate: criar,
      isPending: false,
    } as unknown as ReturnType<typeof useCriarObservacao>);
    vi.mocked(useApagarObservacao).mockReturnValue({
      mutate: apagar,
      isPending: false,
    } as unknown as ReturnType<typeof useApagarObservacao>);
  });

  it('envia a observação com o equipeId da equipe aberta', () => {
    renderizar([]);
    fireEvent.change(screen.getByPlaceholderText('Nova observação sobre esta equipe…'), {
      target: { value: 'Rever coordenação' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Enviar observação' }));
    expect(criar).toHaveBeenCalledWith(
      { texto: 'Rever coordenação', equipeId: 'eq-1' },
      expect.anything(),
    );
  });

  it('mostra Apagar só nas observações com minha=true', () => {
    renderizar([obs('o1', true), obs('o2', false)]);
    expect(screen.getAllByRole('button', { name: 'Apagar' })).toHaveLength(1);
  });

  it('Apagar pede confirmação inline e só então chama o mutate', () => {
    renderizar([obs('o1', true)]);
    fireEvent.click(screen.getByRole('button', { name: 'Apagar' }));
    expect(apagar).not.toHaveBeenCalled();
    expect(screen.getByText('Apagar esta observação?')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Sim' }));
    expect(apagar).toHaveBeenCalledWith('o1', expect.anything());
  });

  it('Cancelar fecha a confirmação sem apagar', () => {
    renderizar([obs('o1', true)]);
    fireEvent.click(screen.getByRole('button', { name: 'Apagar' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(apagar).not.toHaveBeenCalled();
    expect(screen.queryByText('Apagar esta observação?')).not.toBeInTheDocument();
  });
});
