import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Trilha } from './trilha';

describe('Trilha', () => {
  it('links nos itens com href e aria-current no último', () => {
    render(
      <Trilha
        itens={[
          { rotulo: 'Paróquias', href: '/conselho/paroquias' },
          { rotulo: 'São Carlo', href: '/conselho/paroquias/p1' },
          { rotulo: 'IV Encontro' },
        ]}
      />,
    );
    const nav = screen.getByRole('navigation', { name: 'Caminho' });
    expect(nav).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Paróquias' })).toHaveAttribute(
      'href',
      '/conselho/paroquias',
    );
    expect(screen.getByRole('link', { name: 'São Carlo' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'IV Encontro' })).not.toBeInTheDocument();
    expect(screen.getByText('IV Encontro')).toHaveAttribute('aria-current', 'page');
  });
});
