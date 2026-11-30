import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const criar = vi.fn();
vi.mock('@/lib/hooks/use-fichas', () => ({
  useCriarServicoExterno: () => ({ mutateAsync: criar, isPending: false }),
}));
vi.mock('@/lib/hooks/use-montagens', () => ({
  useEquipes: () => ({
    data: [
      { id: 'e-animacao', nome: 'Equipe da Animação', slug: 'animacao' },
      { id: 'e-cozinha', nome: 'Equipe da Cozinha', slug: 'cozinha' },
    ],
  }),
}));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

import { ServicoExternoDialog } from './servico-externo-dialog';

describe('ServicoExternoDialog', () => {
  beforeAll(() => {
    globalThis.ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    } as unknown as typeof ResizeObserver;
  });
  beforeEach(() => criar.mockReset().mockResolvedValue({}));

  it('não envia sem a paróquia', async () => {
    const user = userEvent.setup();
    render(<ServicoExternoDialog fichaId="f1" open onOpenChange={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: 'Adicionar' }));

    expect(await screen.findByText('Informe a paróquia')).toBeInTheDocument();
    expect(criar).not.toHaveBeenCalled();
  });

  it('envia paróquia, encontro, equipe e coordenação', async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    render(<ServicoExternoDialog fichaId="f1" open onOpenChange={onOpenChange} />);

    await user.type(screen.getByLabelText('Paróquia'), 'PSCJ');
    await user.type(screen.getByLabelText('Nº do encontro'), '17');
    // Pelo teclado: no jsdom o Select do Radix não abre por clique.
    screen.getByRole('combobox', { name: 'Equipe' }).focus();
    await user.keyboard('{Enter}');
    await user.click(await screen.findByRole('option', { name: 'Equipe da Animação' }));
    await user.click(screen.getByRole('button', { name: 'Adicionar' }));

    expect(criar).toHaveBeenCalledWith({
      paroquiaNome: 'PSCJ',
      numeroEncontro: 17,
      equipeId: 'e-animacao',
      coordenou: false,
    });
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});
