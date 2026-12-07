import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/hooks/use-conselho', () => ({
  useCriarObservacao: vi.fn(),
  useApagarObservacao: vi.fn(),
}));

import { useApagarObservacao, useCriarObservacao } from '@/lib/hooks/use-conselho';
import type { ObservacaoConselho } from '@/lib/types';
import { ObservacoesMontagemPanel } from './observacoes-montagem-panel';

const criar = vi.fn();
const EQUIPE = { id: 'eq-1', nome: 'Eq. de Canto', slug: 'canto' };

function obs(id: string, deEquipe: boolean): ObservacaoConselho {
  return {
    id,
    texto: `Observação ${id}`,
    createdAt: '2026-12-07T20:00:00Z',
    usuario: { nome: 'Ana' },
    equipeId: deEquipe ? EQUIPE.id : null,
    equipe: deEquipe ? EQUIPE : null,
    minha: false,
  };
}

describe('ObservacoesMontagemPanel', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useCriarObservacao).mockReturnValue({
      mutate: criar,
      isPending: false,
    } as unknown as ReturnType<typeof useCriarObservacao>);
    vi.mocked(useApagarObservacao).mockReturnValue({
      mutate: vi.fn(),
      isPending: false,
    } as unknown as ReturnType<typeof useApagarObservacao>);
  });

  it('lista só as observações sem equipe', () => {
    render(
      <ObservacoesMontagemPanel
        montagemId="m1"
        observacoes={[obs('geral', false), obs('canto', true)]}
        isLoading={false}
      />,
    );
    expect(screen.getByText('Observação geral')).toBeInTheDocument();
    expect(screen.queryByText('Observação canto')).not.toBeInTheDocument();
  });

  it('avisa quantas observações há em equipes', () => {
    render(
      <ObservacoesMontagemPanel
        montagemId="m1"
        observacoes={[obs('a', true), obs('b', true)]}
        isLoading={false}
      />,
    );
    expect(screen.getByText('Também há 2 observações em equipes')).toBeInTheDocument();
  });

  it('no singular quando é uma só', () => {
    render(
      <ObservacoesMontagemPanel montagemId="m1" observacoes={[obs('a', true)]} isLoading={false} />,
    );
    expect(screen.getByText('Também há 1 observação em equipe')).toBeInTheDocument();
  });

  it('envia sem equipeId', () => {
    render(<ObservacoesMontagemPanel montagemId="m1" observacoes={[]} isLoading={false} />);
    fireEvent.change(screen.getByPlaceholderText(/Deixar uma observação/), {
      target: { value: 'Montagem equilibrada' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Enviar observação' }));
    expect(criar).toHaveBeenCalledWith({ texto: 'Montagem equilibrada' }, expect.anything());
  });
});
