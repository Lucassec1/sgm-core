import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/hooks/use-conselho', () => ({
  useConselhoMontagem: vi.fn(),
  useConselhoObservacoes: vi.fn(() => ({ data: [], isLoading: false })),
  useConselhoQuadrantes: vi.fn(() => ({ data: [], isLoading: false })),
  useCriarObservacao: vi.fn(() => ({ mutate: vi.fn(), isPending: false })),
  useApagarObservacao: vi.fn(() => ({ mutate: vi.fn(), isPending: false })),
}));

import { useConselhoMontagem } from '@/lib/hooks/use-conselho';
import { MontagemConselho } from '@/components/conselho/montagem-conselho';

function equipe(id: string, nome: string, ordem: number, aceitos: number, vagas: number) {
  return {
    id: `v-${id}`,
    equipeId: id,
    equipe: { id, nome, slug: id, ordem, ehCirculos: false },
    cargo: { id: `c-${id}`, nome: 'Componentes', ordem: 1 },
    quantidadeCasais: vagas,
    quantidadeRapazes: 0,
    quantidadeMocas: 0,
    alocacoes: Array.from({ length: aceitos }, (_, i) => ({
      id: `${id}-${i}`,
      tipoPessoa: 'CASAL',
      fichaCasal: { nomeEle: `Ele ${id}${i}`, nomeEla: `Ela ${id}${i}` },
      status: 'ACEITO',
    })),
  };
}

function comMontagem(vagas: unknown[]) {
  vi.mocked(useConselhoMontagem).mockReturnValue({
    data: {
      id: 'm1',
      numeroEncontro: 4,
      data: '2099-02-20T12:00:00.000Z',
      padroeiro: null,
      paroquia: { id: 'p1', nome: 'São Carlo' },
      vagas,
    },
    isLoading: false,
    isError: false,
  } as unknown as ReturnType<typeof useConselhoMontagem>);
}

function renderizar() {
  render(<MontagemConselho id="m1" />);
}

describe('Montagem do Conselho', () => {
  beforeEach(() => vi.clearAllMocks());

  it('título em romano e trilha até a paróquia', () => {
    comMontagem([equipe('canto', 'Equipe do Canto', 1, 1, 1)]);
    renderizar();
    expect(screen.getByRole('heading', { name: 'IV Encontro' })).toBeInTheDocument();
    const trilha = screen.getByRole('navigation', { name: 'Caminho' });
    expect(trilha).toHaveTextContent('Paróquias');
    expect(screen.getByRole('link', { name: 'São Carlo' })).toHaveAttribute(
      'href',
      '/conselho/paroquias/p1',
    );
  });

  it('"Só equipes com pendência" esconde as equipes fechadas', () => {
    comMontagem([
      equipe('canto', 'Equipe do Canto', 1, 2, 2),
      equipe('cozinha', 'Equipe da Cozinha', 2, 1, 3),
    ]);
    renderizar();
    expect(screen.getByText('Equipe do Canto')).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText('Só equipes com pendência'));
    expect(screen.queryByText('Equipe do Canto')).not.toBeInTheDocument();
    expect(screen.getByText('Equipe da Cozinha')).toBeInTheDocument();
  });

  it('com tudo fechado e o filtro marcado avisa', () => {
    comMontagem([equipe('canto', 'Equipe do Canto', 1, 2, 2)]);
    renderizar();
    fireEvent.click(screen.getByLabelText('Só equipes com pendência'));
    expect(screen.getByText('Todas as equipes estão fechadas.')).toBeInTheDocument();
  });
});
