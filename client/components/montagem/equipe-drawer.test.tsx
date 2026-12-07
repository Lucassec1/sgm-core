import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/hooks/use-montagens', () => ({
  useUpdateAlocacao: vi.fn(() => ({ mutate: vi.fn(), mutateAsync: vi.fn() })),
}));
vi.mock('./vaga-alocacoes', () => ({ VagaAlocacoes: () => null }));

import type { ObservacaoConselho, VagaMontagem } from '@/lib/types';
import { EquipeDrawer } from './equipe-drawer';

const EQUIPE = { id: 'eq-1', nome: 'Eq. de Canto', slug: 'canto', ordem: 5, ehCirculos: false };
const VAGAS = [
  {
    id: 'v1',
    equipeId: EQUIPE.id,
    equipe: EQUIPE,
    cargo: { id: 'c1', nome: 'Componentes', ordem: 1 },
    quantidadeCasais: 0,
    quantidadeRapazes: 1,
    quantidadeMocas: 0,
  },
] as unknown as VagaMontagem[];

function renderizar(observacoes?: ObservacaoConselho[]) {
  render(
    <EquipeDrawer
      montagemId="m1"
      vagas={VAGAS}
      alocacoesPorVaga={new Map()}
      circulosFechado
      todasVagas={VAGAS}
      todasAlocacoes={[]}
      encontroAnterior={3}
      observacoes={observacoes}
      open
      onOpenChange={() => {}}
    />,
  );
}

describe('EquipeDrawer — observações do Conselho', () => {
  it('mostra as observações da equipe no topo, com quem escreveu', () => {
    renderizar([
      {
        id: 'o1',
        texto: 'Canto precisa de mais vozes',
        createdAt: '2026-12-07T20:00:00Z',
        usuario: { nome: 'Ana' },
        equipeId: EQUIPE.id,
        equipe: { id: EQUIPE.id, nome: EQUIPE.nome, slug: EQUIPE.slug },
      },
    ]);
    expect(screen.getByText('Observações do Conselho')).toBeInTheDocument();
    expect(screen.getByText('Canto precisa de mais vozes')).toBeInTheDocument();
    expect(screen.getByText('Ana')).toBeInTheDocument();
  });

  it('sem observações não mostra a seção', () => {
    renderizar([]);
    expect(screen.queryByText('Observações do Conselho')).not.toBeInTheDocument();
  });
});
