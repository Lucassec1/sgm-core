import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/hooks/use-conselho', () => ({ useConselhoVisaoGeral: vi.fn() }));

import { useConselhoVisaoGeral } from '@/lib/hooks/use-conselho';
import ConselhoVisaoGeralPage from './page';

function comDados(data: unknown) {
  vi.mocked(useConselhoVisaoGeral).mockReturnValue({
    data,
    isLoading: false,
    isError: false,
  } as ReturnType<typeof useConselhoVisaoGeral>);
}

const VAZIO = { emAndamento: [], semEncontro: [], finalizadas: [] };

describe('Visão geral do Conselho', () => {
  beforeEach(() => vi.clearAllMocks());

  it('avisa quando nenhuma paróquia está montando', () => {
    comDados(VAZIO);
    render(<ConselhoVisaoGeralPage />);
    expect(
      screen.getByText('Nenhuma paróquia está montando um encontro agora.'),
    ).toBeInTheDocument();
  });

  it('lista as paróquias sem encontro em andamento, com link', () => {
    comDados({ ...VAZIO, semEncontro: [{ id: 'p2', nome: 'Basílica' }] });
    render(<ConselhoVisaoGeralPage />);
    expect(screen.getByRole('link', { name: 'Basílica' })).toHaveAttribute(
      'href',
      '/conselho/paroquias/p2',
    );
  });

  it('finalizados ficam recolhidos num details com a contagem', () => {
    comDados({
      ...VAZIO,
      finalizadas: [
        {
          id: 'm3',
          numeroEncontro: 3,
          data: '2026-07-18T12:00:00.000Z',
          paroquia: { id: 'p1', nome: 'São Carlo' },
        },
      ],
    });
    render(<ConselhoVisaoGeralPage />);
    const resumo = screen.getByText('Encontros finalizados (1)');
    expect(resumo.closest('details')).not.toHaveAttribute('open');
    expect(screen.getByRole('link', { name: /São Carlo · III Encontro/ })).toHaveAttribute(
      'href',
      '/conselho/montagem/m3',
    );
  });
});
