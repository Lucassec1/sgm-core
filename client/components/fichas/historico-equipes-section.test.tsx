import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

const remover = vi.fn();
vi.mock('@/lib/hooks/use-fichas', () => ({
  useHistoricoEquipes: vi.fn(),
  useServicosExternos: () => ({
    data: [
      {
        id: 's1',
        fichaId: 'f1',
        paroquiaNome: 'PSCJ',
        numeroEncontro: 17,
        coordenou: false,
        equipe: { id: 'e', nome: 'Equipe da Animação', slug: 'animacao' },
      },
    ],
    isLoading: false,
  }),
  useRemoverServicoExterno: () => ({ mutateAsync: remover, isPending: false }),
  useCriarServicoExterno: () => ({ mutateAsync: vi.fn(), isPending: false }),
}));
vi.mock('@/lib/hooks/use-montagens', () => ({ useEquipes: () => ({ data: [] }) }));
vi.mock('@/lib/hooks/use-fichas-casais', () => ({ useHistoricoEquipesCasal: vi.fn() }));

import { useHistoricoEquipes } from '@/lib/hooks/use-fichas';
import { HistoricoEquipesLista, HistoricoEquipesSection } from './historico-equipes-section';
import { ServicosExternosSection } from './servicos-externos-section';

const item = (id: string, outraParoquia: boolean) => ({
  id,
  status: 'ACEITO' as const,
  createdAt: '2027-01-01T00:00:00Z',
  outraParoquia,
  vagaMontagem: {
    equipe: { id: 'e', nome: 'Equipe da Cozinha', slug: 'cozinha' },
    cargo: { id: 'c', nome: 'Componentes' },
    montagem: {
      numeroEncontro: 1,
      data: '2027-01-10T00:00:00Z',
      status: 'FINALIZADA' as const,
      paroquia: { nome: 'Paróquia Nova' },
    },
  },
});

describe('HistoricoEquipesLista', () => {
  it('serviço em outra paróquia (implantação) mostra o nome dela; o da própria, não', () => {
    render(
      <HistoricoEquipesLista
        isLoading={false}
        historico={[item('a1', true), item('a2', false)] as never}
      />,
    );
    expect(screen.getAllByText('Paróquia Nova')).toHaveLength(1);
  });

  it('mostra a data do encontro no dia gravado (10/01), não no dia anterior pelo fuso', () => {
    render(<HistoricoEquipesLista isLoading={false} historico={[item('a1', false)] as never} />);
    expect(screen.getByText(/10\/01\/2027/)).toBeInTheDocument();
  });
});

describe('ServicosExternosSection', () => {
  it('mostra o serviço em outra paróquia com equipe, encontro e paróquia', () => {
    render(<ServicosExternosSection fichaId="f1" />);
    expect(screen.getByText('Equipe da Animação')).toBeInTheDocument();
    expect(screen.getByText('XVII PSCJ')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Adicionar serviço em outra paróquia' }),
    ).toBeInTheDocument();
  });

  it('remove só depois de confirmar', async () => {
    const user = userEvent.setup();
    render(<ServicosExternosSection fichaId="f1" />);

    await user.click(screen.getByRole('button', { name: 'Remover Equipe da Animação' }));
    expect(remover).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Sim, remover' }));

    expect(remover).toHaveBeenCalledWith('s1');
  });
});

describe('HistoricoEquipesSection', () => {
  it('sem montagens mas com serviço em outra paróquia, não diz que nunca serviu', () => {
    vi.mocked(useHistoricoEquipes).mockReturnValue({ data: [], isLoading: false } as never);
    render(<HistoricoEquipesSection fichaId="f1" />);

    expect(screen.getByText('Equipe da Animação')).toBeInTheDocument();
    expect(screen.queryByText('Ainda não serviu em nenhuma equipe.')).not.toBeInTheDocument();
  });
});
