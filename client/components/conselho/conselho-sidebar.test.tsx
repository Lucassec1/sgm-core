import { render, screen } from '@testing-library/react';
import { beforeAll, describe, expect, it, vi } from 'vitest';

vi.mock('next/navigation', () => ({ usePathname: vi.fn(() => '/conselho/paroquias/p1') }));
vi.mock('@/components/conta-menu', () => ({ ContaMenu: () => null }));

import { SidebarProvider } from '@/components/ui/sidebar';
import { ConselhoSidebar, itemAtivo } from './conselho-sidebar';

beforeAll(() => {
  window.matchMedia ??= ((query: string) => ({
    matches: false,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  })) as unknown as typeof window.matchMedia;
});

describe('ConselhoSidebar', () => {
  it('mostra Visão geral, Paróquias e Implantações', () => {
    render(
      <SidebarProvider>
        <ConselhoSidebar />
      </SidebarProvider>,
    );
    expect(screen.getByRole('link', { name: 'Visão geral' })).toHaveAttribute('href', '/conselho');
    expect(screen.getByRole('link', { name: 'Paróquias' })).toHaveAttribute(
      'href',
      '/conselho/paroquias',
    );
    expect(screen.getByRole('link', { name: 'Implantações' })).toHaveAttribute(
      'href',
      '/conselho/implantacoes',
    );
  });
});

describe('itemAtivo', () => {
  it('Visão geral só em /conselho exato', () => {
    expect(itemAtivo('/conselho', '/conselho')).toBe(true);
    expect(itemAtivo('/conselho/paroquias', '/conselho')).toBe(false);
  });

  it('Paróquias ativo nas páginas de paróquia e de montagem', () => {
    expect(itemAtivo('/conselho/paroquias/p1', '/conselho/paroquias')).toBe(true);
    expect(itemAtivo('/conselho/montagem/m1', '/conselho/paroquias')).toBe(true);
  });

  it('Implantações ativo nas suas páginas', () => {
    expect(itemAtivo('/conselho/implantacoes', '/conselho/implantacoes')).toBe(true);
    expect(itemAtivo('/conselho/implantacoes', '/conselho/paroquias')).toBe(false);
  });
});
