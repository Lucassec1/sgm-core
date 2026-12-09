import { render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/hooks/use-conselho', () => ({ useParoquias: vi.fn() }));
vi.mock('@/components/conselho/paroquia-conta', () => ({
  NovaParoquiaDialog: () => <button type="button">Nova paróquia</button>,
  TrocarEmailParoquiaDialog: () => <button type="button">Trocar e-mail</button>,
  RedefinirAcessoButton: () => <button type="button">Redefinir acesso</button>,
}));

import { useParoquias } from '@/lib/hooks/use-conselho';
import ConselhoParoquiasPage from './page';

vi.mocked(useParoquias).mockReturnValue({
  data: [
    {
      id: 'p1',
      nome: 'São Carlo',
      usuarios: [{ id: 'u1', login: 'sc@gmail.com', ativo: true, aguardandoPrimeiroAcesso: false }],
      encontroEmAndamento: { id: 'm4', numeroEncontro: 4 },
    },
    {
      id: 'p2',
      nome: 'Basílica',
      usuarios: [{ id: 'u2', login: 'b@gmail.com', ativo: true, aguardandoPrimeiroAcesso: true }],
      encontroEmAndamento: null,
    },
    { id: 'p3', nome: 'Bom Parto', usuarios: [], encontroEmAndamento: null },
  ],
  isLoading: false,
  isError: false,
} as unknown as ReturnType<typeof useParoquias>);

describe('Paróquias (Conselho)', () => {
  it('cada linha mostra o encontro em andamento e a situação do acesso', () => {
    render(<ConselhoParoquiasPage />);
    const saoCarlo = screen.getByRole('group', { name: 'São Carlo' });
    expect(within(saoCarlo).getByText('IV Encontro em andamento')).toBeInTheDocument();
    expect(within(saoCarlo).getByText('Acesso ativo')).toBeInTheDocument();
    expect(within(saoCarlo).getByRole('link', { name: 'São Carlo' })).toHaveAttribute(
      'href',
      '/conselho/paroquias/p1',
    );

    const basilica = screen.getByRole('group', { name: 'Basílica' });
    expect(within(basilica).getByText('Sem encontro em andamento')).toBeInTheDocument();
    expect(within(basilica).getByText('Aguardando primeiro acesso')).toBeInTheDocument();

    expect(
      within(screen.getByRole('group', { name: 'Bom Parto' })).getByText('Sem conta'),
    ).toBeInTheDocument();
  });

  it('a lista não tem ações de conta (ficam na página da paróquia)', () => {
    render(<ConselhoParoquiasPage />);
    expect(screen.queryByRole('button', { name: 'Trocar e-mail' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Redefinir acesso' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Nova paróquia' })).toBeInTheDocument();
  });
});
