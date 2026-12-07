import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/hooks/use-montagens', () => ({
  useQuadrantes: vi.fn(() => ({ data: undefined, isLoading: false })),
  useUploadQuadrante: vi.fn(() => ({ mutateAsync: vi.fn() })),
  useDeleteQuadrante: vi.fn(() => ({ mutateAsync: vi.fn() })),
}));
vi.mock('@/lib/hooks/use-conselho', () => ({ useConselhoQuadrantes: vi.fn() }));

import { useConselhoQuadrantes } from '@/lib/hooks/use-conselho';
import { QuadrantesSection } from './quadrantes-section';

function conselhoCom(data: unknown) {
  vi.mocked(useConselhoQuadrantes).mockReturnValue({ data, isLoading: false } as ReturnType<
    typeof useConselhoQuadrantes
  >);
}

describe('QuadrantesSection (Conselho)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('vazio avisa que a paróquia ainda não anexou, sem botão de enviar', () => {
    conselhoCom([]);
    render(<QuadrantesSection montagemId="m1" fonte="conselho" />);
    expect(
      screen.getByText('A paróquia ainda não anexou quadrantes a este encontro.'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Enviar PDF/ })).not.toBeInTheDocument();
  });

  it('baixa pela rota do Conselho e não oferece remover', () => {
    conselhoCom([
      {
        id: 'q1',
        montagemId: 'm1',
        nomeOriginal: 'quadrante.pdf',
        mimeType: 'application/pdf',
        tamanhoBytes: 2048,
        createdAt: '2026-12-07T20:00:00Z',
      },
    ]);
    render(<QuadrantesSection montagemId="m1" fonte="conselho" />);
    expect(screen.getByRole('link', { name: /Baixar/ })).toHaveAttribute(
      'href',
      expect.stringContaining('/conselho/montagens/m1/quadrantes/q1/download'),
    );
    expect(screen.queryByRole('button', { name: 'Remover' })).not.toBeInTheDocument();
  });
});
