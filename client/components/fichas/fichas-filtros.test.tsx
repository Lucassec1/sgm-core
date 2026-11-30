import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/hooks/use-fichas', () => ({
  useEncontros: () => ({ data: [6, 5] }),
}));

import { FichasFiltros } from './fichas-filtros';

// Número do encontro é opcional por enquanto (design de 30/11/2026): o filtro ganha "Sem encontro".
describe('FichasFiltros', () => {
  it('"Sem encontro" filtra as fichas sem número do encontro', async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<FichasFiltros value={{}} onChange={onChange} />);

    // Pelo teclado: no jsdom o Select do Radix não abre por clique.
    screen.getByRole('combobox', { name: 'Filtrar por encontro' }).focus();
    await user.keyboard('{Enter}');
    await user.click(await screen.findByRole('option', { name: 'Sem encontro' }));

    expect(onChange).toHaveBeenCalledWith({ numeroEncontro: undefined, semEncontro: true });
  });

  it('escolher um encontro desliga o "Sem encontro"', async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<FichasFiltros value={{ semEncontro: true }} onChange={onChange} />);

    screen.getByRole('combobox', { name: 'Filtrar por encontro' }).focus();
    await user.keyboard('{Enter}');
    await user.click(await screen.findByRole('option', { name: '6º Encontro' }));

    expect(onChange).toHaveBeenCalledWith({ numeroEncontro: 6, semEncontro: undefined });
  });
});
